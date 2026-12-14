
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SimpleDAO
 * @notice DAO с голосованием и передачей голосов
 */
contract SimpleDAO {

    // STATE

    mapping(address => uint256) public votes;

    uint256 public totalVotes;
    address[] public founders;

    uint256 public proposalCount;
    uint256 public transferCount;

    // Реестр учредителей без повторений
    mapping(address => bool) private registeredFounder;

    struct Proposal {
        string description;
        string[] options;
        uint256[] voteCounts;
        uint256 deadline;
        uint256 totalVotersAtStart;
        uint256 votedCount;
        bool executed;
    }

    struct TransferProposal {
        address from;
        address to;
        uint256 amount;
        uint256 yesVotes;
        uint256 totalVotesAtStart;
        bool executed;
    }

    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => TransferProposal) public transferProposals;

    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => bool)) public hasVotedTransfer;

    // Снимки распределения голосов
    mapping(uint256 => mapping(address => uint256))
        private proposalWeights;

    mapping(uint256 => mapping(address => uint256))
        private transferWeights;

    // EVENTS

    event ProposalCreated(
        uint256 indexed id,
        address creator,
        string description
    );

    event Voted(
        uint256 indexed proposalId,
        address voter,
        uint256 optionIndex,
        uint256 weight
    );

    event ProposalFinished(
        uint256 indexed id,
        uint256 winningOption
    );

    event TransferProposed(
        uint256 indexed id,
        address from,
        address to,
        uint256 amount
    );

    event TransferExecuted(
        uint256 indexed id,
        address from,
        address to,
        uint256 amount
    );

    // CONSTRUCTOR

    constructor(
        address[] memory _founders,
        uint256[] memory _votes
    ) {
        require(
            _founders.length == _votes.length,
            "Length mismatch"
        );

        require(_founders.length > 0, "Empty founders");

        for (uint256 i = 0; i < _founders.length; i++) {
            address founder = _founders[i];

            require(founder != address(0), "Zero address");

            require(
                !registeredFounder[founder],
                "Duplicate founder"
            );

            registeredFounder[founder] = true;

            votes[founder] = _votes[i];
            totalVotes += _votes[i];

            founders.push(founder);
        }

        require(totalVotes > 0, "No initial votes");
    }

    // Создание снимка текущего распределения голосов

    function _snapshotWeights(
        mapping(address => uint256) storage snapshot
    ) private returns (uint256 count) {

        for (uint256 i = 0; i < founders.length; i++) {
            address founder = founders[i];

            if (votes[founder] > 0) {
                snapshot[founder] = votes[founder];
                count++;
            }
        }
    }

    // PROPOSALS

    function createProposal(
        string memory description,
        string[] memory options,
        uint256 durationInSeconds
    ) external returns (uint256 proposalId) {

        require(votes[msg.sender] > 0, "No voting power");
        require(options.length >= 2, "Need at least 2 options");
        require(durationInSeconds > 0, "Duration must be > 0");

        proposalId = proposalCount;

        Proposal storage p = proposals[proposalId];

        p.description = description;
        p.options = options;
        p.voteCounts = new uint256[](options.length);

        p.deadline = block.timestamp + durationInSeconds;

        p.totalVotersAtStart = _snapshotWeights(
            proposalWeights[proposalId]
        );

        p.votedCount = 0;
        p.executed = false;

        proposalCount++;

        emit ProposalCreated(
            proposalId,
            msg.sender,
            description
        );
    }

    function vote(
        uint256 proposalId,
        uint256 optionIndex
    ) external {

        require(proposalId < proposalCount, "Invalid proposal");

        Proposal storage p = proposals[proposalId];

        require(!p.executed, "Already executed");
        require(block.timestamp < p.deadline, "Voting ended");

        require(
            !hasVoted[proposalId][msg.sender],
            "Already voted"
        );

        require(
            optionIndex < p.options.length,
            "Invalid option"
        );

        // Используем вес на момент создания предложения
        uint256 weight = proposalWeights[proposalId][msg.sender];

        require(weight > 0, "No voting power");

        p.voteCounts[optionIndex] += weight;
        p.votedCount++;

        hasVoted[proposalId][msg.sender] = true;

        emit Voted(
            proposalId,
            msg.sender,
            optionIndex,
            weight
        );

        // Все учредители проголосовали
        if (p.votedCount == p.totalVotersAtStart) {
            p.executed = true;

            emit ProposalFinished(
                proposalId,
                _winningOption(p)
            );
        }
    }

    // VIEW FUNCTIONS

    function getProposal(uint256 id)
        external
        view
        returns (
            string memory description,
            string[] memory options,
            uint256[] memory voteCounts,
            uint256 deadline,
            uint256 totalVotersAtStart,
            uint256 votedCount,
            bool executed
        )
    {
        require(id < proposalCount, "Invalid proposal");

        Proposal storage p = proposals[id];

        return (
            p.description,
            p.options,
            p.voteCounts,
            p.deadline,
            p.totalVotersAtStart,
            p.votedCount,
            p.executed
        );
    }

    function isProposalFinished(uint256 id)
        public
        view
        returns (bool)
    {
        require(id < proposalCount, "Invalid proposal");

        Proposal storage p = proposals[id];

        return (
            p.executed ||
            block.timestamp >= p.deadline ||
            p.votedCount == p.totalVotersAtStart
        );
    }

    function _winningOption(Proposal storage p)
        private
        view
        returns (uint256)
    {
        uint256 maxVotes = 0;
        uint256 winner = 0;

        for (uint256 i = 0; i < p.voteCounts.length; i++) {

            if (p.voteCounts[i] > maxVotes) {
                maxVotes = p.voteCounts[i];
                winner = i;
            }
        }

        return winner;
    }

    function getWinningOption(uint256 id)
        external
        view
        returns (uint256)
    {
        require(
            isProposalFinished(id),
            "Voting not finished"
        );

        return _winningOption(proposals[id]);
    }

    // Дополнительная фиксация завершения после дедлайна

    function finalizeProposal(uint256 id) external {

        require(id < proposalCount, "Invalid proposal");

        Proposal storage p = proposals[id];

        require(!p.executed, "Already executed");

        require(
            isProposalFinished(id),
            "Voting not finished"
        );

        p.executed = true;

        emit ProposalFinished(id, _winningOption(p));
    }

    function getVotes(address account)
        external
        view
        returns (uint256)
    {
        return votes[account];
    }

    function getFounderCount()
        external
        view
        returns (uint256)
    {
        return founders.length;
    }

    // TRANSFER VOTES

    function proposeTransferVotes(
        address from,
        address to,
        uint256 amount
    ) external returns (uint256) {

        require(votes[msg.sender] > 0, "No voting power");

        require(
            from != address(0) && to != address(0),
            "Zero address"
        );

        require(from != to, "Same address");
        require(amount > 0, "Amount must be > 0");
        require(votes[from] >= amount, "Insufficient votes");

        uint256 transferId = transferCount;

        TransferProposal storage tp =
            transferProposals[transferId];

        tp.from = from;
        tp.to = to;
        tp.amount = amount;
        tp.yesVotes = 0;
        tp.totalVotesAtStart = totalVotes;
        tp.executed = false;

        // Фиксируем веса для голосования за передачу
        _snapshotWeights(transferWeights[transferId]);

        transferCount++;

        emit TransferProposed(
            transferId,
            from,
            to,
            amount
        );

        return transferId;
    }

    function voteForTransfer(
        uint256 transferId,
        bool support
    ) external {

        require(transferId < transferCount, "Invalid transfer");

        TransferProposal storage tp =
            transferProposals[transferId];

        require(!tp.executed, "Already executed");

        require(
            !hasVotedTransfer[transferId][msg.sender],
            "Already voted"
        );

        uint256 weight =
            transferWeights[transferId][msg.sender];

        require(weight > 0, "No voting power");

        hasVotedTransfer[transferId][msg.sender] = true;

        if (support) {
            tp.yesVotes += weight;
        }
    }

    function executeTransfer(uint256 transferId) external {

        require(transferId < transferCount, "Invalid transfer");

        TransferProposal storage tp =
            transferProposals[transferId];

        require(!tp.executed, "Already executed");

        // Строго больше 50%
        require(
            tp.yesVotes > tp.totalVotesAtStart / 2,
            "Not enough yes votes"
        );

        require(
            votes[tp.from] >= tp.amount,
            "Insufficient balance"
        );

        votes[tp.from] -= tp.amount;
        votes[tp.to] += tp.amount;

        // Добавляем нового учредителя без дублирования
        if (!registeredFounder[tp.to]) {

            registeredFounder[tp.to] = true;
            founders.push(tp.to);
        }

        tp.executed = true;

        emit TransferExecuted(
            transferId,
            tp.from,
            tp.to,
            tp.amount
        );
    }
}