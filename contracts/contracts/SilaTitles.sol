// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SilaDocuments} from "./SilaDocuments.sol";

/// @title SilaTitles: an electronic bill of lading's title, one token per eBL, moved only on its holder's signature
/// @notice The public mirror of each eBL in Sila's register (docs/adr/0022), the way CargoX records title documents on
///         Polygon: the token is held by the company that holds the bill, every move is tagged with its action
///         (CargoX's TRANSFER_POSSESSION, REQUEST_SURRENDER_FOR_DELIVERY, ACCEPT_SURRENDER_FOR_DELIVERY, and the rest of
///         DCSA's), and the token is burned when surrender for delivery is accepted. Each move is signed by a key of
///         the company holding the bill (the carrier signs its issue) and relayed by Sila, which pays for it. Companies and keys are SilaDocuments'. Sila's register stays the legal
///         record (DL 148/2025); the chain shows every step of it, in order, to anyone.
contract SilaTitles is ERC721, EIP712, AccessControl {
    /// @notice Submits what the companies signed, and pays for it.
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");
    /// @notice Records an eBL arriving from another platform, after Sila verified the other platform's envelope (DCSA
    ///         PINT): that platform's signature isn't a key on this chain.
    bytes32 public constant PLATFORM_ROLE = keccak256("PLATFORM_ROLE");

    bytes32 public constant ISSUE = keccak256("ISSUE");
    bytes32 public constant TRANSFER_POSSESSION = keccak256("TRANSFER_POSSESSION");
    bytes32 public constant REQUEST_SURRENDER_FOR_DELIVERY = keccak256("REQUEST_SURRENDER_FOR_DELIVERY");
    bytes32 public constant ACCEPT_SURRENDER_FOR_DELIVERY = keccak256("ACCEPT_SURRENDER_FOR_DELIVERY");
    bytes32 public constant REQUEST_SURRENDER_FOR_AMENDMENT = keccak256("REQUEST_SURRENDER_FOR_AMENDMENT");
    bytes32 public constant AMEND = keccak256("AMEND");
    bytes32 public constant REJECT_SURRENDER = keccak256("REJECT_SURRENDER");
    bytes32 public constant SWITCH_TO_PAPER = keccak256("SWITCH_TO_PAPER");
    bytes32 public constant LEAVE_TO_PLATFORM = keccak256("LEAVE_TO_PLATFORM");
    bytes32 public constant ARRIVE_FROM_PLATFORM = keccak256("ARRIVE_FROM_PLATFORM");

    bytes32 public constant ISSUE_TYPEHASH = keccak256("Issue(bytes32 bl,address carrier,address to,bytes32 digest,uint64 deadline)");
    bytes32 public constant MOVE_TYPEHASH = keccak256("Move(uint256 tokenId,bytes32 action,address to,bytes32 data,uint64 moves,uint64 deadline)");

    /// @notice A bill's state: its carrier, how many moves so far (each signature names the next, so none replays), the
    ///         SHA-256 of its current version, and while it's surrendered, to which end and by whom.
    struct Title {
        address carrier;
        uint64 moves;
        bytes32 digest;
        address requester;
        uint8 pending; // 0 none, 1 surrender for delivery, 2 surrender for amendment
    }

    /// @notice A move the company signs: which bill, the action, to whom (where it goes anywhere), the action's data
    ///         (an amendment's new SHA-256, the other platform's reference), and the move it is.
    struct Move {
        uint256 tokenId;
        bytes32 action;
        address to;
        bytes32 data;
        uint64 moves;
        uint64 deadline;
    }

    SilaDocuments public immutable registry;
    mapping(uint256 tokenId => Title) private _titles;

    event Issued(uint256 indexed tokenId, address indexed carrier, address indexed to, bytes32 bl, bytes32 digest, address signer);
    event Action(uint256 indexed tokenId, bytes32 indexed action, address indexed by, address to, bytes32 data, uint64 moves, address signer);

    error NotRegistered(address inbox);
    error BadSignature();
    error Expired(uint64 deadline);
    error AlreadyIssued(uint256 tokenId);
    error NoTitle(uint256 tokenId);
    error StaleMove(uint64 expected, uint64 got);
    error NotNow(bytes32 action);
    error BadAction(bytes32 action);
    error EmptyDigest();
    error MovesOnlyBySignature();

    constructor(address admin, SilaDocuments registry_, address relayer, address platform) ERC721("Sila electronic bills of lading", "SILAEBL") EIP712("SilaTitles", "1") {
        registry = registry_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        if (relayer != address(0)) _grantRole(RELAYER_ROLE, relayer);
        if (platform != address(0)) _grantRole(PLATFORM_ROLE, platform);
    }

    function tokenIdOf(bytes32 bl) public pure returns (uint256) {
        return uint256(keccak256(abi.encode(bl)));
    }

    function titleOf(uint256 tokenId) external view returns (Title memory t, address holder) {
        t = _titles[tokenId];
        if (t.carrier == address(0)) revert NoTitle(tokenId);
        holder = _ownerOf(tokenId);
    }

    function issueHash(bytes32 bl, address carrier, address to, bytes32 digest, uint64 deadline) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(ISSUE_TYPEHASH, bl, carrier, to, digest, deadline)));
    }

    function moveHash(Move calldata m) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(MOVE_TYPEHASH, m.tokenId, m.action, m.to, m.data, m.moves, m.deadline)));
    }

    /// @notice The carrier issues the bill to its first holder (the shipper, or the consignee named).
    function issue(bytes32 bl, address carrier, address to, bytes32 digest, uint64 deadline, address signer, bytes calldata signature)
        external
        onlyRole(RELAYER_ROLE)
        returns (uint256 id)
    {
        if (deadline < block.timestamp) revert Expired(deadline);
        if (!registry.signedBy(carrier, issueHash(bl, carrier, to, digest, deadline), signer, signature)) revert BadSignature();
        id = _start(bl, carrier, to, digest);
        emit Issued(id, carrier, to, bl, digest, signer);
        emit Action(id, ISSUE, carrier, to, digest, 0, signer);
    }

    /// @notice An eBL that came from another platform, its envelope verified by Sila: held by the company it came to.
    function arrive(bytes32 bl, address carrier, address to, bytes32 digest, bytes32 ref) external onlyRole(PLATFORM_ROLE) returns (uint256 id) {
        if (carrier == address(0)) revert NotRegistered(carrier);
        id = _start(bl, carrier, to, digest);
        emit Action(id, ARRIVE_FROM_PLATFORM, address(0), to, ref, 0, msg.sender);
    }

    function _start(bytes32 bl, address carrier, address to, bytes32 digest) internal returns (uint256 id) {
        if (!registry.registered(to)) revert NotRegistered(to);
        if (digest == bytes32(0)) revert EmptyDigest();
        id = tokenIdOf(bl);
        if (_titles[id].carrier != address(0)) revert AlreadyIssued(id);
        _titles[id] = Title(carrier, 0, digest, address(0), 0);
        _mint(to, id);
    }

    /// @notice A move, signed by the company holding the bill: its holder moves it; while it is surrendered, the company
    ///         it was surrendered to (the carrier, or the carrier's agent at the port of discharge) holds it and answers.
    function move(Move calldata m, address signer, bytes calldata signature) external onlyRole(RELAYER_ROLE) {
        Title storage t = _titles[m.tokenId];
        if (t.carrier == address(0)) revert NoTitle(m.tokenId);
        address holder = _ownerOf(m.tokenId);
        if (holder == address(0)) revert NotNow(m.action); // delivered, switched to paper, or gone to another platform
        if (m.deadline < block.timestamp) revert Expired(m.deadline);
        if (m.moves != t.moves) revert StaleMove(t.moves, m.moves);
        bytes32 a = m.action;
        bool answer = a == ACCEPT_SURRENDER_FOR_DELIVERY || a == AMEND || a == REJECT_SURRENDER;
        if (a != SWITCH_TO_PAPER && (answer ? t.pending == 0 : t.pending != 0)) revert NotNow(a);
        if (!registry.signedBy(holder, moveHash(m), signer, signature)) revert BadSignature();
        t.moves += 1;
        address to = m.to;
        if (a == TRANSFER_POSSESSION || a == REQUEST_SURRENDER_FOR_DELIVERY || a == REQUEST_SURRENDER_FOR_AMENDMENT) {
            // a surrender for amendment goes to the carrier, which amends; for delivery, to the carrier or its agent
            if (a == REQUEST_SURRENDER_FOR_AMENDMENT || (a == REQUEST_SURRENDER_FOR_DELIVERY && to == address(0))) to = t.carrier;
            if (!registry.registered(to)) revert NotRegistered(to);
            if (to == holder) revert NotNow(a);
            if (a != TRANSFER_POSSESSION) {
                t.requester = holder;
                t.pending = a == REQUEST_SURRENDER_FOR_DELIVERY ? 1 : 2;
            }
            _transfer(holder, to, m.tokenId);
        } else if (a == ACCEPT_SURRENDER_FOR_DELIVERY || a == SWITCH_TO_PAPER || a == LEAVE_TO_PLATFORM) {
            if (a == ACCEPT_SURRENDER_FOR_DELIVERY && t.pending != 1) revert NotNow(a);
            to = address(0);
            _clear(t);
            _burn(m.tokenId);
        } else if (a == AMEND || a == REJECT_SURRENDER) {
            if (a == AMEND) {
                if (t.pending != 2) revert NotNow(a);
                if (m.data == bytes32(0)) revert EmptyDigest();
                t.digest = m.data;
            }
            to = t.requester;
            _clear(t);
            _transfer(holder, to, m.tokenId);
        } else {
            revert BadAction(a);
        }
        emit Action(m.tokenId, a, holder, to, m.data, t.moves, signer);
    }

    function _clear(Title storage t) internal {
        t.requester = address(0);
        t.pending = 0;
    }

    /// @notice Title moves only through move(): ERC-721's own transfers (which name who authorised them) are closed.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (auth != address(0)) revert MovesOnlyBySignature();
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 id) public view override(ERC721, AccessControl) returns (bool) {
        return super.supportsInterface(id);
    }
}
