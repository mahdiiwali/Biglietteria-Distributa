// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title TicketingLedger
 * @notice Immutable on-chain ledger for ticket lifecycle events.
 *         Records every purchase, cancellation, validation, and transfer
 *         as a permanent Ethereum blockchain event.
 *
 * @dev Deployed on a local Hardhat Ethereum node for the Biglietteria
 *      Distribuita project. The backend (Node.js + ethers.js) calls
 *      this contract instead of a custom blockchain simulation.
 */
contract TicketingLedger {

    // =========================================================================
    // ENUMS
    // =========================================================================

    /**
     * @notice The four types of actions that can be performed on a ticket.
     */
    enum ActionType {
        Purchase,   // 0 - Ticket bought by a user
        Cancel,     // 1 - Ticket cancelled, seat freed
        Validate,   // 2 - Ticket scanned at venue entrance
        Transfer    // 3 - Ticket holder name updated
    }

    // =========================================================================
    // DATA STRUCTURES
    // =========================================================================

    /**
     * @notice A single on-chain record of a ticket lifecycle action.
     * @dev Stored in the `ticketEvents` array — permanent and immutable.
     */
    struct TicketEvent {
        ActionType action;      // Type of action performed
        string ticketId;        // Unique QR code / ticket identifier
        string eventId;         // MongoDB Event document ID
        string seatId;          // MongoDB Seat document ID
        string holderName;      // Full name of the ticket holder
        uint256 timestamp;      // Unix timestamp of when the action occurred
        address caller;         // Ethereum address that called this function
    }

    // =========================================================================
    // STATE VARIABLES
    // =========================================================================

    /**
     * @notice The permanent, append-only ledger of all ticket events.
     * @dev Stored in EVM storage — survives across transactions.
     */
    TicketEvent[] public ticketEvents;

    /**
     * @notice The address that deployed this contract (the backend wallet).
     */
    address public owner;

    // =========================================================================
    // EVENTS (Ethereum event logs — queryable off-chain)
    // =========================================================================

    /**
     * @notice Emitted every time a ticket action is recorded on-chain.
     * @dev These events are indexed and queryable via ethers.js filters.
     */
    event TicketActionRecorded(
        ActionType indexed action,
        string ticketId,
        string holderName,
        uint256 timestamp,
        address indexed caller
    );

    // =========================================================================
    // CONSTRUCTOR
    // =========================================================================

    /**
     * @notice Sets the contract owner to the deploying wallet address.
     */
    constructor() {
        owner = msg.sender;
    }

    // =========================================================================
    // WRITE FUNCTIONS
    // =========================================================================

    /**
     * @notice Records any ticket lifecycle action on the blockchain.
     * @param action     The ActionType enum value (0=Purchase, 1=Cancel, etc.)
     * @param ticketId   Unique identifier of the ticket (QR code string)
     * @param eventId    The MongoDB ID of the associated event
     * @param seatId     The MongoDB ID of the associated seat
     * @param holderName Full name of the person holding this ticket
     *
     * @dev This function is called by the backend (ethers.js) whenever a ticket
     *      action occurs. Each call sends a real Ethereum transaction and produces
     *      a unique txHash stored in MongoDB as proof of the action.
     */
    function recordAction(
        ActionType action,
        string calldata ticketId,
        string calldata eventId,
        string calldata seatId,
        string calldata holderName
    ) external {
        TicketEvent memory newEvent = TicketEvent({
            action:     action,
            ticketId:   ticketId,
            eventId:    eventId,
            seatId:     seatId,
            holderName: holderName,
            timestamp:  block.timestamp,
            caller:     msg.sender
        });

        ticketEvents.push(newEvent);

        emit TicketActionRecorded(action, ticketId, holderName, block.timestamp, msg.sender);
    }

    // =========================================================================
    // READ FUNCTIONS (view — free, no gas)
    // =========================================================================

    /**
     * @notice Returns the total number of ticket events recorded on this ledger.
     */
    function getEventCount() external view returns (uint256) {
        return ticketEvents.length;
    }

    /**
     * @notice Returns a specific ticket event by its index in the ledger array.
     * @param index  Zero-based index of the event to retrieve.
     */
    function getEvent(uint256 index) external view returns (TicketEvent memory) {
        require(index < ticketEvents.length, "TicketingLedger: index out of range");
        return ticketEvents[index];
    }

    /**
     * @notice Returns all recorded ticket events in a single call.
     * @dev For large datasets this could exceed gas limits — acceptable for demo.
     */
    function getAllEvents() external view returns (TicketEvent[] memory) {
        return ticketEvents;
    }
}
