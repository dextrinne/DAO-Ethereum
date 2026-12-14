
const { ethers, network } = require("hardhat");
const { getDao } = require("./lib/dao");

async function main() {

    const { dao, deployment } = await getDao();

    const totalVotes = await dao.totalVotes();
    const proposalCount = await dao.proposalCount();
    const transferCount = await dao.transferCount();

    const founderCount = await dao.getFounderCount();

    console.log("\n========== DAO INFORMATION ==========");

    console.log("Network:", network.name);
    console.log("Contract:", deployment.contractAddress);
    console.log("Total votes:", totalVotes.toString());
    console.log("Registered founders:", founderCount.toString());
    console.log("Proposals:", proposalCount.toString());
    console.log("Transfers:", transferCount.toString());

    const participants = [];

    for (const participant of deployment.participants) {

        const votes = await dao.getVotes(
            participant.address
        );

        const balance = await ethers.provider.getBalance(
            participant.address
        );

        const percentage =
            Number(votes) / Number(totalVotes) * 100;

        participants.push({
            Participant: participant.name,
            Address: participant.address,
            Votes: votes.toString(),
            Share: percentage.toFixed(2) + "%",
            ETH: Number(
                ethers.formatEther(balance)
            ).toFixed(6)
        });
    }

    console.log("\nParticipants:");

    console.table(participants);

    console.log("\n========== PROPOSALS ==========");

    if (proposalCount === 0n) {
        console.log("No proposals");
    }

    for (let id = 0n; id < proposalCount; id++) {

        const proposal = await dao.getProposal(id);

        const finished = await dao.isProposalFinished(id);

        console.log("\nProposal ID:", id.toString());
        console.log("Description:", proposal.description);

        console.log(
            "Deadline:",
            new Date(
                Number(proposal.deadline) * 1000
            ).toISOString()
        );

        console.log(
            "Status:",
            finished ? "Finished" : "Active"
        );

        console.log(
            "Participants voted:",
            proposal.votedCount.toString(),
            "/",
            proposal.totalVotersAtStart.toString()
        );

        const results = [];

        for (let i = 0; i < proposal.options.length; i++) {

            results.push({
                Index: i,
                Option: proposal.options[i],
                Votes: proposal.voteCounts[i].toString()
            });
        }

        console.table(results);

        if (finished) {

            const winner = await dao.getWinningOption(id);

            console.log(
                "Winning option:",
                proposal.options[Number(winner)]
            );
        }
    }

    console.log("\n========== TRANSFERS ==========");

    if (transferCount === 0n) {
        console.log("No transfers");
    }

    for (let id = 0n; id < transferCount; id++) {

        const transfer = await dao.transferProposals(id);

        const approved =
            transfer.yesVotes >
            transfer.totalVotesAtStart / 2n;

        console.log("\nTransfer ID:", id.toString());
        console.log("From:", transfer.from);
        console.log("To:", transfer.to);
        console.log("Amount:", transfer.amount.toString());
        console.log("Yes votes:", transfer.yesVotes.toString());

        console.log(
            "Total votes:",
            transfer.totalVotesAtStart.toString()
        );

        console.log("Approved:", approved);
        console.log("Executed:", transfer.executed);
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
