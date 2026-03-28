// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ShieldVote
 * @dev Secure, anonymous, and immutable e-voting smart contract with "Silent Override" capability.
 */
contract ShieldVote {
    address public owner;
    bool public electionStarted;
    
    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
    }

    mapping(uint256 => Candidate) public candidates;
    uint256[] public candidateIds;
    
    // Anonymized voter identification using commitment hashes
    mapping(bytes32 => bool) public hasVoted;
    mapping(bytes32 => uint256) public voterToCandidate; // hash -> candidateId
    
    event VoteCast(bytes32 indexed commitmentHash, uint256 candidateId, bool isUpdate);
    event ElectionStarted();

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    modifier electionActive() {
        require(electionStarted, "Election is not active");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev Initialize candidates and start the election.
     */
    function startElection(string[] memory _names) external onlyOwner {
        require(!electionStarted, "Election already started");
        
        for (uint256 i = 0; i < _names.length; i++) {
            uint256 id = i + 1;
            candidates[id] = Candidate(id, _names[i], 0);
            candidateIds.push(id);
        }
        
        electionStarted = true;
        emit ElectionStarted();
    }

    /**
     * @dev Cast a vote using a commitment hash. 
     * Supports "Silent Override": Voter can change their vote.
     */
    function castVote(bytes32 _commitmentHash, uint256 _candidateId) external electionActive {
        require(candidates[_candidateId].id != 0, "Invalid candidate ID");

        bool isUpdate = false;

        // "Silent Override" logic
        if (hasVoted[_commitmentHash]) {
            // Decrement old candidate count
            uint256 oldCandidateId = voterToCandidate[_commitmentHash];
            if (candidates[oldCandidateId].voteCount > 0) {
                candidates[oldCandidateId].voteCount--;
            }
            isUpdate = true;
        } else {
            hasVoted[_commitmentHash] = true;
        }

        // Increment new candidate count
        candidates[_candidateId].voteCount++;
        voterToCandidate[_commitmentHash] = _candidateId;

        emit VoteCast(_commitmentHash, _candidateId, isUpdate);
    }

    /**
     * @dev Returns all candidates and their current tallies.
     */
    function getResults() external view returns (Candidate[] memory) {
        Candidate[] memory results = new Candidate[](candidateIds.length);
        for (uint256 i = 0; i < candidateIds.length; i++) {
            results[i] = candidates[candidateIds[i]];
        }
        return results;
    }

    /**
     * @dev Check if a specific hash has already participated.
     */
    function checkVoter(bytes32 _commitmentHash) external view returns (bool) {
        return hasVoted[_commitmentHash];
    }
}
