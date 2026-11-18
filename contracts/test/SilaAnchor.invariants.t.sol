// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {SilaAnchor} from "../contracts/SilaAnchor.sol";
import {TestBase} from "./TestBase.sol";

/// @notice What the invariant fuzzer calls, in random order and with random inputs: right anchors, wrong anchors and
///         revocations. It keeps a record (ghost state) of what was anchored to check the contract against.
contract AnchorHandler {
    SilaAnchor public a;
    bytes32[] public anchored;
    uint256 public refused;

    constructor(SilaAnchor a_) {
        a = a_;
    }

    function count() external view returns (uint256) {
        return anchored.length;
    }

    function anchorNext(bytes32 seed, uint32 size) external {
        bytes32 root = keccak256(abi.encode(seed, anchored.length));
        uint64 n = a.lastBatch() + 1;
        a.anchor(n, root, a.lastRoot(), uint64(anchored.length) * 100, uint64(anchored.length) * 100 + 99, size == 0 ? 1 : size);
        anchored.push(root);
    }

    function anchorAnything(uint64 n, bytes32 root, bytes32 prev, uint64 first, uint64 last, uint32 size) external {
        try a.anchor(n, root, prev, first, last, size) {
            anchored.push(root);
        } catch {
            refused++;
        }
    }

    function revokeOne(uint256 i) external {
        if (anchored.length == 0) return;
        bytes32 root = anchored[i % anchored.length];
        if (!a.isRevoked(root)) a.revoke(root);
    }
}

contract SilaAnchorInvariants is TestBase {
    SilaAnchor internal a;
    AnchorHandler internal h;

    function setUp() public {
        a = new SilaAnchor("Sila evidence ledger", address(this), address(0));
        h = new AnchorHandler(a);
        a.grantRole(a.ANCHOR_ROLE(), address(h));
        a.grantRole(a.REVOKER_ROLE(), address(h));
    }

    /// @dev only the handler is called by the fuzzer
    function targetContracts() public view returns (address[] memory t) {
        t = new address[](1);
        t[0] = address(h);
    }

    /// a root once anchored stays anchored, revoked or not
    function invariant_rootsStayIssued() public view {
        for (uint256 i = 0; i < h.count(); i++) assertTrue(a.isIssued(h.anchored(i)), "an anchored root is still issued");
    }

    /// the batches are numbered 1..last with no gap, each holding the root anchored in that turn, the last one on top
    function invariant_batchesAreContiguous() public view {
        assertEq(a.lastBatch(), h.count(), "every anchor moved the count by one");
        for (uint64 i = 1; i <= a.lastBatch(); i++) assertEq(a.batchRoot(i), h.anchored(i - 1), "batch i holds the i-th root");
        assertEq(a.lastRoot(), a.lastBatch() == 0 ? bytes32(0) : a.batchRoot(a.lastBatch()), "the last root is the last batch's");
        assertEq(a.batchRoot(a.lastBatch() + 1), bytes32(0), "nothing past the last batch");
    }
}
