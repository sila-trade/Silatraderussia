// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title SilaAnchor: the public anchor of Sila's evidence ledger
/// @notice Holds the Merkle roots of the ledger's batches and nothing else: no documents, no names, no personal data
///         (research/23 §8.1). Each batch links to the root before it, in order, so a skipped, repeated or reordered
///         batch can't be anchored. Read functions follow OpenAttestation's DocumentStore (isIssued, isRevoked), so
///         TradeTrust-ecosystem verifiers can read it. Not upgradeable: a new version is a new address.
contract SilaAnchor is AccessControl {
    /// @notice Held by the anchoring service's key (in an HSM in production).
    bytes32 public constant ANCHOR_ROLE = keccak256("ANCHOR_ROLE");
    /// @notice Marks a root as revoked (a batch anchored in error); held behind the admin's multisig.
    bytes32 public constant REVOKER_ROLE = keccak256("REVOKER_ROLE");

    string public name;
    string public constant version = "1.0.0";

    /// @notice The last batch anchored (0 before the first) and its root.
    uint64 public lastBatch;
    bytes32 public lastRoot;

    /// @notice The block a root was anchored in (0: never).
    mapping(bytes32 root => uint256 blockNumber) public documentIssued;
    /// @notice The block a root was revoked in (0: not revoked).
    mapping(bytes32 root => uint256 blockNumber) public documentRevoked;
    /// @notice Each batch's root, by its number.
    mapping(uint64 batch => bytes32 root) public batchRoot;

    /// @notice OpenAttestation's event for an issued root.
    event DocumentIssued(bytes32 indexed document);
    event DocumentRevoked(bytes32 indexed document);
    /// @notice A batch anchored: its number, its root, the root before it, and the run of ledger events it covers.
    event BatchAnchored(uint64 indexed batch, bytes32 indexed root, bytes32 prevRoot, uint64 firstSeq, uint64 lastSeq, uint32 size);

    error OutOfOrder(uint64 expected, uint64 given);
    error WrongPrevious(bytes32 expected, bytes32 given);
    error EmptyRoot();
    error AlreadyIssued(bytes32 root);
    error NotIssued(bytes32 root);
    error AlreadyRevoked(bytes32 root);
    error BadRange();

    constructor(string memory name_, address admin, address anchorer) {
        name = name_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(REVOKER_ROLE, admin);
        if (anchorer != address(0)) _grantRole(ANCHOR_ROLE, anchorer);
    }

    /// @notice Anchor the next batch: its number must follow the last one and its previous root must be the last root.
    function anchor(uint64 batch, bytes32 root, bytes32 prevRoot, uint64 firstSeq, uint64 lastSeq, uint32 size) external onlyRole(ANCHOR_ROLE) {
        if (batch != lastBatch + 1) revert OutOfOrder(lastBatch + 1, batch);
        if (prevRoot != lastRoot) revert WrongPrevious(lastRoot, prevRoot);
        if (root == bytes32(0)) revert EmptyRoot();
        if (documentIssued[root] != 0) revert AlreadyIssued(root);
        if (size == 0 || firstSeq > lastSeq) revert BadRange();
        lastBatch = batch;
        lastRoot = root;
        batchRoot[batch] = root;
        documentIssued[root] = block.number;
        emit DocumentIssued(root);
        emit BatchAnchored(batch, root, prevRoot, firstSeq, lastSeq, size);
    }

    /// @notice Mark an anchored root as revoked. It stays issued: revocation is recorded beside it, never instead of it.
    function revoke(bytes32 root) external onlyRole(REVOKER_ROLE) returns (bytes32) {
        if (documentIssued[root] == 0) revert NotIssued(root);
        if (documentRevoked[root] != 0) revert AlreadyRevoked(root);
        documentRevoked[root] = block.number;
        emit DocumentRevoked(root);
        return root;
    }

    // ---------------------------------------------------------------- OpenAttestation DocumentStore reads

    function isIssued(bytes32 document) public view returns (bool) {
        return documentIssued[document] != 0;
    }

    function getIssuedBlock(bytes32 document) external view returns (uint256) {
        if (!isIssued(document)) revert NotIssued(document);
        return documentIssued[document];
    }

    function isIssuedBefore(bytes32 document, uint256 blockNumber) external view returns (bool) {
        return documentIssued[document] != 0 && documentIssued[document] <= blockNumber;
    }

    function isRevoked(bytes32 document) public view returns (bool) {
        return documentRevoked[document] != 0;
    }

    function isRevokedBefore(bytes32 document, uint256 blockNumber) external view returns (bool) {
        return documentRevoked[document] != 0 && documentRevoked[document] <= blockNumber;
    }
}
