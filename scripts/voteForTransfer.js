
const { getDao, getUint } = require("./lib/dao");

async function main() {

    const actor = process.env.DAO_ACTOR || "B";

    const transferId = getUint("DAO_TRANSFER_ID");

    const supportValue = process.env.DAO_SUPPORT;

    if (
        supportValue !== "true" &&
        supportValue !== "false"
    ) {
        throw new Error("DAO_SUPPORT must be true or false");
    }

    const support = supportValue === "true";

    const { dao, deployment } = await getDao(actor);

    const participant = deployment.participants.find(
        item => item.name === actor
    );

    const transfer = await dao.transferProposals(transferId);

    if (transfer.executed) {
        throw new Error("Transfer already executed");
    }

    if (
        await dao.hasVotedTransfer(
            transferId,
            participant.address
        )
    ) {
        throw new Error("Participant has already voted");
    }

    const tx = await dao.voteForTransfer(
        transferId,
        support
    );

    const receipt = await tx.wait();

    const result = await dao.transferProposals(transferId);

    const approved =
        result.yesVotes > result.totalVotesAtStart / 2n;

    const percentage =
        Number(result.yesVotes) /
        Number(result.totalVotesAtStart) * 100;

    console.log("\nTransfer vote accepted");

    console.log("Participant:", actor);
    console.log("Transfer ID:", transferId.toString());
    console.log("Decision:", support ? "YES" : "NO");

    console.log("Transaction hash:", tx.hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    console.log("\nCurrent results:");

    console.log("Yes votes:", result.yesVotes.toString());

    console.log(
        "Total votes:",
        result.totalVotesAtStart.toString()
    );

    console.log(
        "Support:",
        percentage.toFixed(2) + "%"
    );

    console.log("Approved:", approved);
    console.log("Executed:", result.executed);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
