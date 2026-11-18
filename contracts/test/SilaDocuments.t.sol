// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {IERC1271} from "@openzeppelin/contracts/interfaces/IERC1271.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {SilaDocuments} from "../contracts/SilaDocuments.sol";
import {TestBase} from "./TestBase.sol";

/// @notice A smart account that signs with its owner's key (ERC-1271): a company key held as a smart account.
contract OwnedAccount is IERC1271 {
    address public owner;
    constructor(address owner_) { owner = owner_; }
    function isValidSignature(bytes32 h, bytes calldata sig) external view returns (bytes4) {
        (address got,,) = ECDSA.tryRecover(h, sig);
        return got == owner ? IERC1271.isValidSignature.selector : bytes4(0xffffffff);
    }
}

/// @notice Builds and signs what the companies sign (the test's own encoding of the typed data, checked against the
///         contract's in one test and against viem's in documents.ts).
abstract contract Signs is TestBase {
    function _sign(uint256 pk, bytes32 h) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, h);
        return abi.encodePacked(r, s, v);
    }

    function _domain(address c, string memory name) internal view returns (bytes32) {
        return keccak256(abi.encode(keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"), keccak256(bytes(name)), keccak256("1"), block.chainid, c));
    }
}

contract SilaDocumentsTest is Signs {
    SilaDocuments internal d;
    address internal admin = address(0xA11CE);
    address internal registrar = address(0x5E7);
    address internal relayer = address(0x7E1A7);
    address internal stranger = address(0xBAD);
    // three companies' inboxes, and a key for two of them
    address internal supplier = address(0x5001);
    address internal importer = address(0x1001);
    address internal broker = address(0xB80);
    uint256 internal supplierPk = 0xA1;
    uint256 internal importerPk = 0xB2;
    address internal supplierKey;
    address internal importerKey;

    event Delivered(uint256 indexed tokenId, address indexed from, bytes32 indexed digest, bytes32 document, bytes16 docType, address signer);
    event Revoked(uint256 indexed tokenId, address indexed from, bytes32 reason, address signer);

    function setUp() public {
        d = new SilaDocuments(admin, registrar, relayer);
        supplierKey = vm.addr(supplierPk);
        importerKey = vm.addr(importerPk);
        vm.startPrank(registrar);
        d.register(supplier);
        d.register(importer);
        d.register(broker);
        d.approveKey(supplier, supplierKey);
        d.approveKey(importer, importerKey);
        vm.stopPrank();
        vm.warp(1_790_000_000);
    }

    function _one(bytes32 doc, address to) internal view returns (SilaDocuments.Deliveries memory s) {
        s.from = supplier;
        s.deliveries = new SilaDocuments.Delivery[](1);
        s.deliveries[0] = SilaDocuments.Delivery(doc, to, keccak256(abi.encode("file", doc)), bytes16("INV"));
        s.deadline = uint64(block.timestamp + 600);
    }

    function _send(SilaDocuments.Deliveries memory s, uint256 pk, address key) internal {
        bytes memory sig = _sign(pk, d.deliveriesHash(s));
        vm.prank(relayer);
        d.deliver(s, key, sig);
    }

    function test_aSignedActMintsOneTokenPerDocumentToEachRecipient() public {
        // the importer releases its invoice and packing list to the broker and the supplier: one act, four tokens
        SilaDocuments.Deliveries memory s;
        s.from = importer;
        s.deadline = uint64(block.timestamp + 600);
        s.deliveries = new SilaDocuments.Delivery[](4);
        bytes32 inv = keccak256("DOC-INV-1");
        bytes32 pl = keccak256("DOC-PL-1");
        s.deliveries[0] = SilaDocuments.Delivery(inv, broker, keccak256("inv file"), bytes16("INV"));
        s.deliveries[1] = SilaDocuments.Delivery(pl, broker, keccak256("pl file"), bytes16("PL"));
        s.deliveries[2] = SilaDocuments.Delivery(inv, supplier, keccak256("inv file"), bytes16("INV"));
        s.deliveries[3] = SilaDocuments.Delivery(pl, supplier, keccak256("pl file"), bytes16("PL"));
        uint256 id = d.tokenIdOf(inv, importer, broker);
        vm.expectEmit(true, true, true, true);
        emit Delivered(id, importer, keccak256("inv file"), inv, bytes16("INV"), importerKey);
        _send(s, importerPk, importerKey);
        assertTrue(d.ownerOf(id) == broker, "held by the recipient's inbox");
        assertEq(d.digestOf(id), keccak256("inv file"), "carrying the file's SHA-256");
        assertEq(d.balanceOf(broker), 2, "the broker holds two");
        assertEq(d.balanceOf(supplier), 2, "the supplier two");
        assertTrue(d.tokenIdOf(inv, importer, supplier) != id, "one token per recipient");
        assertEq(d.revokedIn(id), 0, "not revoked");
    }

    function test_theContractsTypedDataIsEIP712s() public view {
        SilaDocuments.Deliveries memory s = _one(keccak256("DOC-INV-2"), importer);
        SilaDocuments.Delivery memory x = s.deliveries[0];
        bytes32 each = keccak256(abi.encode(keccak256("Delivery(bytes32 document,address to,bytes32 digest,bytes16 docType)"), x.document, x.to, x.digest, x.docType));
        bytes32 set = keccak256(abi.encode(
            keccak256("Deliveries(address from,Delivery[] deliveries,uint64 deadline)Delivery(bytes32 document,address to,bytes32 digest,bytes16 docType)"),
            s.from, keccak256(abi.encodePacked(each)), s.deadline));
        assertEq(d.deliveriesHash(s), keccak256(abi.encodePacked("\x19\x01", _domain(address(d), "SilaDocuments"), set)), "the hash a wallet shows and signs");
    }

    function test_onlyTheSendingCompanysKeySigns() public {
        SilaDocuments.Deliveries memory s = _one(keccak256("DOC-INV-3"), importer);
        // the importer's key can't send as the supplier
        bytes memory sig = _sign(importerPk, d.deliveriesHash(s));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotItsKey.selector, importerKey, supplier));
        d.deliver(s, importerKey, sig);
        // the supplier's key named, someone else's signature
        vm.prank(relayer);
        vm.expectRevert(SilaDocuments.BadSignature.selector);
        d.deliver(s, supplierKey, sig);
        // the act changed after signing: another recipient added
        bytes memory good = _sign(supplierPk, d.deliveriesHash(s));
        s.deliveries[0].docType = bytes16("PL");
        vm.prank(relayer);
        vm.expectRevert(SilaDocuments.BadSignature.selector);
        d.deliver(s, supplierKey, good);
    }

    function test_refusesWhatTheRulesDont() public {
        SilaDocuments.Deliveries memory s = _one(keccak256("DOC-INV-4"), importer);
        // only the relayer submits
        bytes memory sig = _sign(supplierPk, d.deliveriesHash(s));
        vm.prank(stranger);
        vm.expectRevert();
        d.deliver(s, supplierKey, sig);
        // once only
        _send(s, supplierPk, supplierKey);
        uint256 id = d.tokenIdOf(s.deliveries[0].document, supplier, importer);
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.AlreadyDelivered.selector, id));
        d.deliver(s, supplierKey, sig);
        // too late
        SilaDocuments.Deliveries memory y = _one(keccak256("DOC-INV-5"), importer);
        y.deadline = uint64(block.timestamp - 1);
        sig = _sign(supplierPk, d.deliveriesHash(y));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.Expired.selector, y.deadline));
        d.deliver(y, supplierKey, sig);
        // to a company Sila hasn't registered, or to itself
        SilaDocuments.Deliveries memory z = _one(keccak256("DOC-INV-6"), stranger);
        sig = _sign(supplierPk, d.deliveriesHash(z));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotRegistered.selector, stranger));
        d.deliver(z, supplierKey, sig);
        z = _one(keccak256("DOC-INV-6"), supplier);
        sig = _sign(supplierPk, d.deliveriesHash(z));
        vm.prank(relayer);
        vm.expectRevert(SilaDocuments.SameCompany.selector);
        d.deliver(z, supplierKey, sig);
        // with no file, or nothing at all
        SilaDocuments.Deliveries memory e = _one(keccak256("DOC-INV-7"), importer);
        e.deliveries[0].digest = bytes32(0);
        sig = _sign(supplierPk, d.deliveriesHash(e));
        vm.prank(relayer);
        vm.expectRevert(SilaDocuments.EmptyDigest.selector);
        d.deliver(e, supplierKey, sig);
        e.deliveries = new SilaDocuments.Delivery[](0);
        sig = _sign(supplierPk, d.deliveriesHash(e));
        vm.prank(relayer);
        vm.expectRevert(SilaDocuments.Nothing.selector);
        d.deliver(e, supplierKey, sig);
    }

    function test_aDisabledKeyOrADeregisteredCompanyStops() public {
        vm.prank(registrar);
        d.disableKey(supplierKey);
        SilaDocuments.Deliveries memory s = _one(keccak256("DOC-INV-8"), importer);
        bytes memory sig = _sign(supplierPk, d.deliveriesHash(s));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotItsKey.selector, supplierKey, supplier));
        d.deliver(s, supplierKey, sig);
        // a new key for the supplier; the importer deregistered can't receive
        uint256 pk2 = 0xC3;
        vm.startPrank(registrar);
        d.approveKey(supplier, vm.addr(pk2));
        d.deregister(importer);
        vm.stopPrank();
        sig = _sign(pk2, d.deliveriesHash(s));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotRegistered.selector, importer));
        d.deliver(s, vm.addr(pk2), sig);
        // a key serves one company; only the registrar registers
        vm.prank(registrar);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.KeyInUse.selector, importerKey));
        d.approveKey(supplier, importerKey);
        vm.prank(stranger);
        vm.expectRevert();
        d.register(stranger);
    }

    function test_aSmartAccountSignsForACompany() public {
        uint256 ownerPk = 0xD4;
        OwnedAccount acct = new OwnedAccount(vm.addr(ownerPk));
        vm.prank(registrar);
        d.approveKey(supplier, address(acct));
        SilaDocuments.Deliveries memory s = _one(keccak256("DOC-INV-9"), importer);
        _send(s, ownerPk, address(acct));
        assertTrue(d.ownerOf(d.tokenIdOf(s.deliveries[0].document, supplier, importer)) == importer, "delivered on the smart account's signature");
    }

    function test_deliveriesDontMove() public {
        SilaDocuments.Deliveries memory s = _one(keccak256("DOC-INV-10"), importer);
        _send(s, supplierPk, supplierKey);
        uint256 id = d.tokenIdOf(s.deliveries[0].document, supplier, importer);
        vm.prank(importer);
        vm.expectRevert(SilaDocuments.DeliveriesDontMove.selector);
        d.transferFrom(importer, stranger, id);
    }

    function test_theSenderRevokesByItsSignatureAndTheRecordStays() public {
        bytes32 doc = keccak256("DOC-INV-11");
        SilaDocuments.Deliveries memory s = _one(doc, importer);
        _send(s, supplierPk, supplierKey);
        uint256 id = d.tokenIdOf(doc, supplier, importer);
        address[] memory to = new address[](1);
        to[0] = importer;
        uint64 deadline = uint64(block.timestamp + 600);
        bytes32 reason = keccak256("Sent in error: replaced by version 2");
        bytes32 h = keccak256(abi.encodePacked("\x19\x01", _domain(address(d), "SilaDocuments"),
            keccak256(abi.encode(d.REVOCATION_TYPEHASH(), supplier, doc, keccak256(abi.encodePacked(to)), reason, deadline))));
        // the importer can't revoke what the supplier sent
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotItsKey.selector, importerKey, supplier));
        d.revoke(supplier, doc, to, reason, deadline, importerKey, _sign(importerPk, h));
        vm.roll(block.number + 5);
        vm.expectEmit(true, true, true, true);
        emit Revoked(id, supplier, reason, supplierKey);
        vm.prank(relayer);
        d.revoke(supplier, doc, to, reason, deadline, supplierKey, _sign(supplierPk, h));
        assertEq(d.revokedIn(id), block.number, "revoked, on record");
        assertTrue(d.ownerOf(id) == importer, "still held: a revoked delivery happened");
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.AlreadyRevoked.selector, id));
        d.revoke(supplier, doc, to, reason, deadline, supplierKey, _sign(supplierPk, h));
        // what wasn't delivered can't be revoked
        to[0] = broker;
        h = keccak256(abi.encodePacked("\x19\x01", _domain(address(d), "SilaDocuments"),
            keccak256(abi.encode(d.REVOCATION_TYPEHASH(), supplier, doc, keccak256(abi.encodePacked(to)), reason, deadline))));
        uint256 none = d.tokenIdOf(doc, supplier, broker);
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotDelivered.selector, none));
        d.revoke(supplier, doc, to, reason, deadline, supplierKey, _sign(supplierPk, h));
    }

    function test_manyActsInOneTransaction() public {
        SilaDocuments.Deliveries[] memory ss = new SilaDocuments.Deliveries[](2);
        address[] memory keys = new address[](2);
        bytes[] memory sigs = new bytes[](2);
        ss[0] = _one(keccak256("DOC-A"), importer);
        ss[1] = _one(keccak256("DOC-B"), broker);
        for (uint256 i; i < 2; ++i) {
            keys[i] = supplierKey;
            sigs[i] = _sign(supplierPk, d.deliveriesHash(ss[i]));
        }
        vm.prank(relayer);
        d.deliverMany(ss, keys, sigs);
        assertEq(d.balanceOf(importer) + d.balanceOf(broker), 2, "both delivered");
        vm.prank(relayer);
        vm.expectRevert(SilaDocuments.LengthMismatch.selector);
        d.deliverMany(ss, new address[](1), sigs);
    }

    function testFuzz_oneTokenPerDocumentSenderAndRecipient(bytes32 a, bytes32 b, address f, address x, address y) public {
        vm.assume(a != b || x != y);
        assertTrue(d.tokenIdOf(a, f, x) != d.tokenIdOf(b, f, y), "distinct deliveries, distinct tokens");
    }
}
