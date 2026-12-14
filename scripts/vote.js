
const { getDao, getUint } = require("./lib/dao");

async function main() {

    const actor = process.env.DAO_ACTOR || "B";

    const proposalId = getUint("DAO_PROPOSAL_ID");
    const optionIndex = getUint("DAO_OPTION");

    const { dao, deployment } = await getDao(actor);

    const participant = deployment.participants.find(
        item => item.name === actor
    );

    const proposal = await dao.getProposal(proposalId);

    if (optionIndex >= BigInt(proposal.options.length)) {
        throw new Error("Invalid option index");
    }

    if (await dao.isProposalFinished(proposalId)) {
        throw new Error("Voting is already finished");
    }

    if (
        await dao.hasVoted(
            proposalId,
            participant.address
        )
    ) {
        throw new Error("Participant has already voted");
    }

    const tx = await dao.vote(
        proposalId,
        optionIndex
    );

    const receipt = await tx.wait();

    const result = await dao.getProposal(proposalId);

    console.log("\nVote accepted");
    console.log("Participant:", actor);
    console.log("Address:", participant.address);
    console.log("Proposal ID:", proposalId.toString());
    console.log("Selected option:", optionIndex.toString());

    console.log(
        "Option:",
        result.options[Number(optionIndex)]
    );

    console.log("Transaction hash:", tx.hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    console.log("\nCurrent results:");

    for (let i = 0; i < result.options.length; i++) {

        console.log(
            result.options[i],
            ":",
            result.voteCounts[i].toString()
        );
    }

    console.log(
        "Participants voted:",
        result.votedCount.toString(),
        "/",
        result.totalVotersAtStart.toString()
    );

    const finished = await dao.isProposalFinished(
        proposalId
    );

    console.log("Voting finished:", finished);

    if (finished) {

        const winner = await dao.getWinningOption(
            proposalId
        );

        console.log(
            "Winning option:",
            result.options[Number(winner)]
        );
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
