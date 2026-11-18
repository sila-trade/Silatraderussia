// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

import {SilaDocuments} from "../contracts/SilaDocuments.sol";
import {SilaTitles} from "../contracts/SilaTitles.sol";
import {Signs} from "./SilaDocuments.t.sol";

/// @notice An eBL's life as CargoX records it: issued by the carrier to the shipper, possession transferred to the
///         consignee, surrendered for delivery and accepted (burned); and what nobody else can do on the way.
contract SilaTitlesTest is Signs {
    SilaDocuments internal reg;
    SilaTitles internal t;
    address internal relayer = address(0x7E1A7);
    address internal platform = address(0x91A7);
    address internal stranger = address(0xBAD);
    address internal carrier = address(0xCA1);
    address internal shipper = address(0x5001);
    address internal consignee = address(0x1001);
    address internal agent = address(0xA6E);
    uint256 internal carrierPk = 0xC1;
    uint256 internal shipperPk = 0xA1;
    uint256 internal consigneePk = 0xB2;
    uint256 internal agentPk = 0xD1;
    bytes32 internal bl = keccak256("eBL COSU6123456780");
    bytes32 internal v1 = keccak256("the bill, version 1");

    event Action(uint256 indexed tokenId, bytes32 indexed action, address indexed by, address to, bytes32 data, uint64 moves, address signer);

    function setUp() public {
        reg = new SilaDocuments(address(this), address(this), address(0));
        t = new SilaTitles(address(this), reg, relayer, platform);
        reg.register(carrier);
        reg.register(shipper);
        reg.register(consignee);
        reg.register(agent);
        reg.approveKey(carrier, vm.addr(carrierPk));
        reg.approveKey(shipper, vm.addr(shipperPk));
        reg.approveKey(consignee, vm.addr(consigneePk));
        reg.approveKey(agent, vm.addr(agentPk));
        vm.warp(1_790_000_000);
    }

    function _issue() internal returns (uint256 id) {
        uint64 deadline = uint64(block.timestamp + 600);
        bytes memory sig = _sign(carrierPk, t.issueHash(bl, carrier, shipper, v1, deadline));
        vm.prank(relayer);
        id = t.issue(bl, carrier, shipper, v1, deadline, vm.addr(carrierPk), sig);
    }

    function _m(uint256 id, bytes32 action, address to, bytes32 data) internal view returns (SilaTitles.Move memory m) {
        (SilaTitles.Title memory s,) = t.titleOf(id);
        m = SilaTitles.Move(id, action, to, data, s.moves, uint64(block.timestamp + 600));
    }

    function _move(SilaTitles.Move memory m, uint256 pk) internal {
        bytes memory sig = _sign(pk, t.moveHash(m));
        vm.prank(relayer);
        t.move(m, vm.addr(pk), sig);
    }

    function _holder(uint256 id) internal view returns (address h) {
        (, h) = t.titleOf(id);
    }

    function test_issuedTransferredSurrenderedAndBurned() public {
        uint256 id = _issue();
        assertTrue(t.ownerOf(id) == shipper, "issued to the shipper");
        // the shipper transfers possession to the consignee
        _move(_m(id, t.TRANSFER_POSSESSION(), consignee, 0), shipperPk);
        assertTrue(_holder(id) == consignee, "the consignee holds it");
        // the consignee surrenders it for delivery to the carrier's agent at the port of discharge
        SilaTitles.Move memory m = _m(id, t.REQUEST_SURRENDER_FOR_DELIVERY(), agent, 0);
        vm.expectEmit(true, true, true, true);
        emit Action(id, t.REQUEST_SURRENDER_FOR_DELIVERY(), consignee, agent, 0, 2, vm.addr(consigneePk));
        _move(m, consigneePk);
        (SilaTitles.Title memory s, address h) = t.titleOf(id);
        assertTrue(h == agent && s.requester == consignee && s.pending == 1, "with the agent, pending delivery");
        // the consignee can't take it back, nor the carrier answer for its agent
        _expectNot(_m(id, t.TRANSFER_POSSESSION(), consignee, 0), consigneePk, abi.encodeWithSelector(SilaTitles.NotNow.selector, t.TRANSFER_POSSESSION()));
        _expectNot(_m(id, t.ACCEPT_SURRENDER_FOR_DELIVERY(), address(0), 0), carrierPk, abi.encodeWithSelector(SilaDocuments.NotItsKey.selector, vm.addr(carrierPk), agent));
        // the agent accepts (it issues the delivery order): burned, the record stays
        _move(_m(id, t.ACCEPT_SURRENDER_FOR_DELIVERY(), address(0), 0), agentPk);
        (s, h) = t.titleOf(id);
        assertTrue(h == address(0) && s.moves == 3 && s.digest == v1, "burned; its record stays");
        // nothing moves it again, nor issues it again
        bytes32 transfer = t.TRANSFER_POSSESSION();
        _expectNot(SilaTitles.Move(id, transfer, shipper, 0, 3, uint64(block.timestamp + 600)), carrierPk, abi.encodeWithSelector(SilaTitles.NotNow.selector, transfer));
        bytes memory sig;
        uint64 deadline = uint64(block.timestamp + 600);
        sig = _sign(carrierPk, t.issueHash(bl, carrier, shipper, v1, deadline));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaTitles.AlreadyIssued.selector, id));
        t.issue(bl, carrier, shipper, v1, deadline, vm.addr(carrierPk), sig);
    }

    function test_onlyTheHolderMovesIt() public {
        uint256 id = _issue();
        SilaTitles.Move memory m = _m(id, t.TRANSFER_POSSESSION(), consignee, 0);
        // the consignee (not yet the holder) can't take it, nor the carrier
        bytes memory sig = _sign(consigneePk, t.moveHash(m));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotItsKey.selector, vm.addr(consigneePk), shipper));
        t.move(m, vm.addr(consigneePk), sig);
        // nor anyone through ERC-721's own transfer, not even the holder's inbox
        vm.prank(shipper);
        vm.expectRevert(SilaTitles.MovesOnlyBySignature.selector);
        t.transferFrom(shipper, consignee, id);
        // a signature for a move already made doesn't replay
        _move(m, shipperPk);
        _move(_m(id, t.TRANSFER_POSSESSION(), shipper, 0), consigneePk);
        sig = _sign(shipperPk, t.moveHash(m));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaTitles.StaleMove.selector, uint64(2), uint64(0)));
        t.move(m, vm.addr(shipperPk), sig);
        // to a company Sila hasn't registered
        _expectNot(_m(id, t.TRANSFER_POSSESSION(), stranger, 0), shipperPk, abi.encodeWithSelector(SilaTitles.NotRegistered.selector, stranger));
    }

    function test_theCarrierAnswersOnlyASurrender() public {
        uint256 id = _issue();
        // nothing to answer yet
        _expectNot(_m(id, t.ACCEPT_SURRENDER_FOR_DELIVERY(), address(0), 0), carrierPk, abi.encodeWithSelector(SilaTitles.NotNow.selector, t.ACCEPT_SURRENDER_FOR_DELIVERY()));
        // surrendered for amendment: delivery can't be accepted on it, the amendment goes back to the holder
        _move(_m(id, t.REQUEST_SURRENDER_FOR_AMENDMENT(), address(0), 0), shipperPk);
        _expectNot(_m(id, t.ACCEPT_SURRENDER_FOR_DELIVERY(), address(0), 0), carrierPk, abi.encodeWithSelector(SilaTitles.NotNow.selector, t.ACCEPT_SURRENDER_FOR_DELIVERY()));
        // the holder can't move it while the carrier has it
        _expectNot(_m(id, t.TRANSFER_POSSESSION(), consignee, 0), shipperPk, abi.encodeWithSelector(SilaTitles.NotNow.selector, t.TRANSFER_POSSESSION()));
        bytes32 v2 = keccak256("the bill, version 2");
        _move(_m(id, t.AMEND(), address(0), v2), carrierPk);
        (SilaTitles.Title memory s, address h) = t.titleOf(id);
        assertTrue(h == shipper && s.digest == v2 && s.pending == 0, "amended and back with the shipper");
        // the holder can't amend its own bill
        _expectNot(_m(id, t.AMEND(), address(0), v2), shipperPk, abi.encodeWithSelector(SilaTitles.NotNow.selector, t.AMEND()));
        // surrendered for delivery (to the carrier, none named) and rejected: back to who surrendered it
        _move(_m(id, t.REQUEST_SURRENDER_FOR_DELIVERY(), address(0), 0), shipperPk);
        _move(_m(id, t.REJECT_SURRENDER(), address(0), 0), carrierPk);
        assertTrue(_holder(id) == shipper, "rejected: back with the shipper");
        // the holder gives it up for paper originals: burned
        _move(_m(id, t.SWITCH_TO_PAPER(), address(0), 0), shipperPk);
        assertTrue(_holder(id) == address(0), "switched to paper");
    }

    function test_toAndFromAnotherPlatform() public {
        uint256 id = _issue();
        bytes32 envelope = keccak256("PINT envelope 7f3a");
        _move(_m(id, t.LEAVE_TO_PLATFORM(), address(0), envelope), shipperPk);
        assertTrue(_holder(id) == address(0), "gone to the other platform");
        // another eBL arrives from a platform: only Sila's platform role records it
        bytes32 other = keccak256("eBL MAEU998877");
        vm.prank(stranger);
        vm.expectRevert();
        t.arrive(other, carrier, consignee, v1, envelope);
        vm.prank(platform);
        uint256 id2 = t.arrive(other, carrier, consignee, v1, envelope);
        assertTrue(t.ownerOf(id2) == consignee, "held by the company it came to");
        // and it surrenders to its carrier like any other
        _move(_m(id2, t.REQUEST_SURRENDER_FOR_DELIVERY(), address(0), 0), consigneePk);
        _move(_m(id2, t.ACCEPT_SURRENDER_FOR_DELIVERY(), address(0), 0), carrierPk);
        assertTrue(_holder(id2) == address(0), "delivered");
    }

    function test_issuedOnlyByTheCarriersKey() public {
        uint64 deadline = uint64(block.timestamp + 600);
        bytes memory sig = _sign(shipperPk, t.issueHash(bl, carrier, shipper, v1, deadline));
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaDocuments.NotItsKey.selector, vm.addr(shipperPk), carrier));
        t.issue(bl, carrier, shipper, v1, deadline, vm.addr(shipperPk), sig);
        sig = _sign(carrierPk, t.issueHash(bl, carrier, stranger, v1, deadline));
        address key = vm.addr(carrierPk);
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(SilaTitles.NotRegistered.selector, stranger));
        t.issue(bl, carrier, stranger, v1, deadline, key, sig);
    }

    function _expectNot(SilaTitles.Move memory m, uint256 pk, bytes memory err) internal {
        bytes memory sig = _sign(pk, t.moveHash(m));
        vm.prank(relayer);
        vm.expectRevert(err);
        t.move(m, vm.addr(pk), sig);
    }
}
