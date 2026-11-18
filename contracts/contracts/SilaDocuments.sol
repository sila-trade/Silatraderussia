// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

/// @title SilaDocuments: one token per document per recipient, signed by the sending company
/// @notice The public record of each delivery of a document through Sila (docs/adr/0022), the way CargoX records its
///         document transfers on Polygon: a token minted to the recipient company's inbox address, carrying the
///         document's SHA-256 and its type, sent only on a signature by a key the sending company holds, with the gas
///         paid by Sila's relayer. Unlike CargoX's, the signature is over typed, readable data (EIP-712) and covers
///         the whole act (these documents, to these companies) the way the person signed it in Sila; a key can be a
///         smart account (ERC-1271, such as one controlled by the signer's passkey); and the source is published.
///         It also holds the companies' inboxes and keys, which SilaTitles reads.
///         No names, no files, no personal data: companies are addresses, and which company holds which address is
///         Sila's record, not the chain's. Delivery tokens don't move (a delivery happened, or it didn't); title to
///         goods (an eBL) moves on SilaTitles. Not upgradeable: a new version is a new address.
contract SilaDocuments is ERC721, EIP712, AccessControl {
    /// @notice Registers companies and approves or disables their keys, after Sila has verified them.
    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");
    /// @notice Submits what the sending companies signed, and pays for it: no company ever needs gas.
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    bytes32 public constant DELIVERY_TYPEHASH = keccak256("Delivery(bytes32 document,address to,bytes32 digest,bytes16 docType)");
    bytes32 public constant DELIVERIES_TYPEHASH =
        keccak256("Deliveries(address from,Delivery[] deliveries,uint64 deadline)Delivery(bytes32 document,address to,bytes32 digest,bytes16 docType)");
    bytes32 public constant REVOCATION_TYPEHASH =
        keccak256("Revocation(address from,bytes32 document,address[] to,bytes32 reason,uint64 deadline)");

    /// @notice One document to one company: Sila's id for the document (hashed), the recipient's inbox, the file's
    ///         SHA-256, and the document's type as Sila's code in ASCII ("INV", "BL", "HEALTH").
    struct Delivery {
        bytes32 document;
        address to;
        bytes32 digest;
        bytes16 docType;
    }

    /// @notice What one signature covers: a company's act of sending these documents to these companies, valid until a
    ///         moment (seconds).
    struct Deliveries {
        address from;
        Delivery[] deliveries;
        uint64 deadline;
    }

    /// @notice A company's inbox address, registered (true) once Sila verified it; and each approved key's company.
    mapping(address inbox => bool) public registered;
    mapping(address signer => address inbox) public companyOf;
    /// @notice The file each token carries (its SHA-256); the block a delivery was revoked in, if it was.
    mapping(uint256 tokenId => bytes32) public digestOf;
    mapping(uint256 tokenId => uint256) public revokedIn;

    event CompanyRegistered(address indexed inbox);
    event CompanyDeregistered(address indexed inbox);
    event KeyApproved(address indexed inbox, address indexed signer);
    event KeyDisabled(address indexed inbox, address indexed signer);
    /// @notice With ERC-721's Transfer (indexed by recipient): found by token, by sender, or by the file itself.
    event Delivered(uint256 indexed tokenId, address indexed from, bytes32 indexed digest, bytes32 document, bytes16 docType, address signer);
    event Revoked(uint256 indexed tokenId, address indexed from, bytes32 reason, address signer);

    error NotRegistered(address inbox);
    error AlreadyRegistered(address inbox);
    error KeyInUse(address signer);
    error NotItsKey(address signer, address inbox);
    error BadSignature();
    error Expired(uint64 deadline);
    error Nothing();
    error AlreadyDelivered(uint256 tokenId);
    error NotDelivered(uint256 tokenId);
    error AlreadyRevoked(uint256 tokenId);
    error SameCompany();
    error EmptyDigest();
    error DeliveriesDontMove();
    error LengthMismatch();

    constructor(address admin, address registrar, address relayer) ERC721("Sila document deliveries", "SILADOC") EIP712("SilaDocuments", "1") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        if (registrar != address(0)) _grantRole(REGISTRAR_ROLE, registrar);
        if (relayer != address(0)) _grantRole(RELAYER_ROLE, relayer);
    }

    // ---------------------------------------------------------------- companies and their keys

    /// @notice Register a verified company's inbox, the address its deliveries are minted to.
    function register(address inbox) external onlyRole(REGISTRAR_ROLE) {
        if (inbox == address(0) || registered[inbox]) revert AlreadyRegistered(inbox);
        registered[inbox] = true;
        emit CompanyRegistered(inbox);
    }

    /// @notice A company suspended or gone: it can neither send nor receive (what it received stays on record).
    function deregister(address inbox) external onlyRole(REGISTRAR_ROLE) {
        if (!registered[inbox]) revert NotRegistered(inbox);
        registered[inbox] = false;
        emit CompanyDeregistered(inbox);
    }

    /// @notice Approve a key to sign for a company: an address (an EOA, or a smart account checked by ERC-1271).
    function approveKey(address inbox, address signer) external onlyRole(REGISTRAR_ROLE) {
        if (!registered[inbox]) revert NotRegistered(inbox);
        if (signer == address(0) || companyOf[signer] != address(0)) revert KeyInUse(signer);
        companyOf[signer] = inbox;
        emit KeyApproved(inbox, signer);
    }

    /// @notice Disable a key (a person who left, a key lost): it signs nothing more; what it signed stays.
    function disableKey(address signer) external onlyRole(REGISTRAR_ROLE) {
        address inbox = companyOf[signer];
        if (inbox == address(0)) revert NotItsKey(signer, address(0));
        delete companyOf[signer];
        emit KeyDisabled(inbox, signer);
    }

    /// @notice Whether a signature is a key of this company's, over this hash (for SilaTitles too).
    function signedBy(address inbox, bytes32 hash, address signer, bytes calldata signature) public view returns (bool) {
        if (companyOf[signer] != inbox) revert NotItsKey(signer, inbox);
        return SignatureChecker.isValidSignatureNow(signer, hash, signature);
    }

    // ---------------------------------------------------------------- deliveries

    /// @notice The token for a document's delivery from one company to another: one per document per recipient.
    function tokenIdOf(bytes32 document, address from, address to) public pure returns (uint256) {
        return uint256(keccak256(abi.encode(document, from, to)));
    }

    /// @notice The typed data a sending company's key signs for an act of sending.
    function deliveriesHash(Deliveries calldata s) public view returns (bytes32) {
        bytes32[] memory each = new bytes32[](s.deliveries.length);
        for (uint256 i; i < each.length; ++i) {
            Delivery calldata d = s.deliveries[i];
            each[i] = keccak256(abi.encode(DELIVERY_TYPEHASH, d.document, d.to, d.digest, d.docType));
        }
        return _hashTypedDataV4(keccak256(abi.encode(DELIVERIES_TYPEHASH, s.from, keccak256(abi.encodePacked(each)), s.deadline)));
    }

    /// @notice Record an act of sending the company signed, minting a token to each recipient's inbox.
    function deliver(Deliveries calldata s, address signer, bytes calldata signature) external onlyRole(RELAYER_ROLE) {
        _deliver(s, signer, signature);
    }

    /// @notice Several companies' acts in one transaction (what waited since the last round).
    function deliverMany(Deliveries[] calldata ss, address[] calldata signers, bytes[] calldata signatures) external onlyRole(RELAYER_ROLE) {
        if (ss.length != signers.length || ss.length != signatures.length) revert LengthMismatch();
        for (uint256 i; i < ss.length; ++i) _deliver(ss[i], signers[i], signatures[i]);
    }

    function _deliver(Deliveries calldata s, address signer, bytes calldata signature) internal {
        if (s.deadline < block.timestamp) revert Expired(s.deadline);
        if (s.deliveries.length == 0) revert Nothing();
        if (!registered[s.from]) revert NotRegistered(s.from);
        if (!signedBy(s.from, deliveriesHash(s), signer, signature)) revert BadSignature();
        for (uint256 i; i < s.deliveries.length; ++i) {
            Delivery calldata d = s.deliveries[i];
            if (!registered[d.to]) revert NotRegistered(d.to);
            if (d.to == s.from) revert SameCompany();
            if (d.digest == bytes32(0)) revert EmptyDigest();
            uint256 id = tokenIdOf(d.document, s.from, d.to);
            if (_ownerOf(id) != address(0)) revert AlreadyDelivered(id);
            digestOf[id] = d.digest;
            _mint(d.to, id);
            emit Delivered(id, s.from, d.digest, d.document, d.docType, signer);
        }
    }

    /// @notice The sending company withdraws a document it sent (sent in error, sent to the wrong company). Each
    ///         delivery stays on record, held by its recipient, marked revoked in a block, with the reason's hash.
    function revoke(address from, bytes32 document, address[] calldata to, bytes32 reason, uint64 deadline, address signer, bytes calldata signature)
        external
        onlyRole(RELAYER_ROLE)
    {
        if (deadline < block.timestamp) revert Expired(deadline);
        bytes32 h = _hashTypedDataV4(keccak256(abi.encode(REVOCATION_TYPEHASH, from, document, keccak256(abi.encodePacked(to)), reason, deadline)));
        if (!signedBy(from, h, signer, signature)) revert BadSignature();
        for (uint256 i; i < to.length; ++i) {
            uint256 id = tokenIdOf(document, from, to[i]);
            if (_ownerOf(id) == address(0)) revert NotDelivered(id);
            if (revokedIn[id] != 0) revert AlreadyRevoked(id);
            revokedIn[id] = block.number;
            emit Revoked(id, from, reason, signer);
        }
    }

    /// @notice Deliveries are records, not assets: minted once, never moved.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (_ownerOf(tokenId) != address(0)) revert DeliveriesDontMove();
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 id) public view override(ERC721, AccessControl) returns (bool) {
        return super.supportsInterface(id);
    }
}
