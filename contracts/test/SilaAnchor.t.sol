// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {SilaAnchor} from "../contracts/SilaAnchor.sol";
import {TestBase} from "./TestBase.sol";

contract SilaAnchorTest is TestBase {
    SilaAnchor internal a;
    address internal admin = address(0xA11CE);
    address internal anchorer = address(0xB0B);
    address internal stranger = address(0xBAD);

    event DocumentIssued(bytes32 indexed document);
    event BatchAnchored(uint64 indexed batch, bytes32 indexed root, bytes32 prevRoot, uint64 firstSeq, uint64 lastSeq, uint32 size);

    bytes32 internal ANCHOR;
    bytes32 internal REVOKER;

    function setUp() public {
        a = new SilaAnchor("Sila evidence ledger", admin, anchorer);
        // read before any prank: a prank applies to the very next call
        ANCHOR = a.ANCHOR_ROLE();
        REVOKER = a.REVOKER_ROLE();
    }

    function _anchor(uint64 n, bytes32 root, bytes32 prev) internal {
        vm.prank(anchorer);
        a.anchor(n, root, prev, n * 10, n * 10 + 9, 10);
    }

    function test_startsEmptyWithItsRoles() public view {
        assertEq(a.lastBatch(), 0, "no batch yet");
        assertEq(a.lastRoot(), bytes32(0), "no root yet");
        assertTrue(a.hasRole(a.DEFAULT_ADMIN_ROLE(), admin), "admin");
        assertTrue(a.hasRole(a.REVOKER_ROLE(), admin), "revoker");
        assertTrue(a.hasRole(a.ANCHOR_ROLE(), anchorer), "anchorer");
        assertTrue(!a.hasRole(a.ANCHOR_ROLE(), admin), "the admin doesn't anchor");
    }

    function test_anchorsBatchesInOrderLinkedRootToRoot() public {
        vm.roll(100);
        vm.expectEmit(true, false, false, true);
        emit DocumentIssued(keccak256("r1"));
        vm.expectEmit(true, true, false, true);
        emit BatchAnchored(1, keccak256("r1"), bytes32(0), 10, 19, 10);
        _anchor(1, keccak256("r1"), bytes32(0));
        vm.roll(101);
        _anchor(2, keccak256("r2"), keccak256("r1"));
        assertEq(a.lastBatch(), 2, "two batches");
        assertEq(a.lastRoot(), keccak256("r2"), "the last root");
        assertEq(a.batchRoot(1), keccak256("r1"), "batch 1");
        assertEq(a.getIssuedBlock(keccak256("r1")), 100, "anchored in block 100");
        assertTrue(a.isIssued(keccak256("r2")), "issued");
        assertTrue(a.isIssuedBefore(keccak256("r1"), 100) && !a.isIssuedBefore(keccak256("r2"), 100), "issued before");
    }

    function test_refusesABatchOutOfOrder() public {
        vm.prank(anchorer);
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.OutOfOrder.selector, uint64(1), uint64(2)));
        a.anchor(2, keccak256("r"), bytes32(0), 0, 0, 1);
        _anchor(1, keccak256("r1"), bytes32(0));
        vm.prank(anchorer);
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.OutOfOrder.selector, uint64(2), uint64(1)));
        a.anchor(1, keccak256("again"), keccak256("r1"), 0, 0, 1);
    }

    function test_refusesAWrongPreviousRoot() public {
        _anchor(1, keccak256("r1"), bytes32(0));
        vm.prank(anchorer);
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.WrongPrevious.selector, keccak256("r1"), keccak256("forged")));
        a.anchor(2, keccak256("r2"), keccak256("forged"), 0, 0, 1);
    }

    function test_refusesAnEmptyOrRepeatedRootAndABadRange() public {
        vm.prank(anchorer);
        vm.expectRevert(SilaAnchor.EmptyRoot.selector);
        a.anchor(1, bytes32(0), bytes32(0), 0, 0, 1);
        _anchor(1, keccak256("r1"), bytes32(0));
        vm.prank(anchorer);
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.AlreadyIssued.selector, keccak256("r1")));
        a.anchor(2, keccak256("r1"), keccak256("r1"), 0, 0, 1);
        vm.prank(anchorer);
        vm.expectRevert(SilaAnchor.BadRange.selector);
        a.anchor(2, keccak256("r2"), keccak256("r1"), 5, 4, 1);
        vm.prank(anchorer);
        vm.expectRevert(SilaAnchor.BadRange.selector);
        a.anchor(2, keccak256("r2"), keccak256("r1"), 0, 0, 0);
    }

    function test_onlyTheAnchorRoleAnchors() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, stranger, ANCHOR));
        a.anchor(1, keccak256("r1"), bytes32(0), 0, 0, 1);
        vm.prank(admin);
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, admin, ANCHOR));
        a.anchor(1, keccak256("r1"), bytes32(0), 0, 0, 1);
    }

    function test_revokingKeepsTheRootIssued() public {
        _anchor(1, keccak256("r1"), bytes32(0));
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, stranger, REVOKER));
        a.revoke(keccak256("r1"));
        vm.roll(500);
        vm.prank(admin);
        a.revoke(keccak256("r1"));
        assertTrue(a.isIssued(keccak256("r1")) && a.isRevoked(keccak256("r1")), "issued and revoked");
        assertTrue(a.isRevokedBefore(keccak256("r1"), 500) && !a.isRevokedBefore(keccak256("r1"), 499), "revoked in block 500");
        vm.prank(admin);
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.AlreadyRevoked.selector, keccak256("r1")));
        a.revoke(keccak256("r1"));
        vm.prank(admin);
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.NotIssued.selector, keccak256("never")));
        a.revoke(keccak256("never"));
        // the chain of batches goes on after a revocation
        _anchor(2, keccak256("r2"), keccak256("r1"));
        assertEq(a.lastBatch(), 2, "goes on");
    }

    function test_unknownRootsReadAsNotIssued() public {
        assertTrue(!a.isIssued(keccak256("x")) && !a.isRevoked(keccak256("x")), "unknown");
        vm.expectRevert(abi.encodeWithSelector(SilaAnchor.NotIssued.selector, keccak256("x")));
        a.getIssuedBlock(keccak256("x"));
    }

    function test_withoutAnAnchorerNoOneAnchorsUntilTheAdminGrantsIt() public {
        SilaAnchor b = new SilaAnchor("x", admin, address(0));
        vm.prank(anchorer);
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, anchorer, ANCHOR));
        b.anchor(1, keccak256("r1"), bytes32(0), 0, 0, 1);
        bytes32 role = b.ANCHOR_ROLE();
        vm.prank(admin);
        b.grantRole(role, anchorer);
        vm.prank(anchorer);
        b.anchor(1, keccak256("r1"), bytes32(0), 0, 0, 1);
        assertEq(b.lastBatch(), 1, "anchored once granted");
    }

    // ---------------------------------------------------------------- fuzz

    function testFuzz_anyRunOfDistinctRootsAnchorsAsAChain(bytes32 seed, uint8 count) public {
        bytes32 prev;
        for (uint64 i = 1; i <= uint64(count % 40) + 1; i++) {
            bytes32 root = keccak256(abi.encode(seed, i));
            _anchor(i, root, prev);
            assertEq(a.batchRoot(i), root, "each batch's root");
            prev = root;
        }
        assertEq(a.lastRoot(), prev, "the last root is the chain's end");
    }

    function testFuzz_noOneButTheAnchorerAnchors(address who, bytes32 root) public {
        vm.assume(who != anchorer && root != bytes32(0));
        vm.prank(who);
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, who, ANCHOR));
        a.anchor(1, root, bytes32(0), 0, 0, 1);
    }

    function testFuzz_anyOtherBatchNumberOrPreviousRootIsRefused(uint64 n, bytes32 prev) public {
        _anchor(1, keccak256("r1"), bytes32(0));
        vm.assume(n != 2 || prev != keccak256("r1"));
        vm.prank(anchorer);
        if (n != 2) vm.expectRevert(abi.encodeWithSelector(SilaAnchor.OutOfOrder.selector, uint64(2), n));
        else vm.expectRevert(abi.encodeWithSelector(SilaAnchor.WrongPrevious.selector, keccak256("r1"), prev));
        a.anchor(n, keccak256("r2"), prev, 0, 0, 1);
    }
}
