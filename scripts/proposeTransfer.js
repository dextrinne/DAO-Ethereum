
const { getDao, getUint } = require("./lib/dao");

async function main() {

    const actor = process.env.DAO_ACTOR || "B";

    const fromName = process.env.DAO_FROM || "B";
    const toName = process.env.DAO_TO || "D";

    const amount = getUint("DAO_AMOUNT");

    const { dao, deployment } = await getDao(actor);

    const from = deployment.participants.find(
        item => item.name === fromName
    );

    const to = deployment.participants.find(
        item => item.name === toName
    );

    if (!from || !to) {
        throw new Error("Unknown participant");
    }

    if (from.address === to.address) {
        throw new Error("Participants must be different");
    }

    if (amount === 0n) {
        throw new Error("Amount must be greater than zero");
    }

    const availableVotes = await dao.getVotes(from.address);

    if (amount > availableVotes) {
        throw new Error("Insufficient voting power");
    }

    console.log("Creator:", actor);
    console.log("From:", fromName, from.address);
    console.log("To:", toName, to.address);
    console.log("Amount:", amount.toString());

    const tx = await dao.proposeTransferVotes(
        from.address,
        to.address,
        amount
    );

    const receipt = await tx.wait();

    let transferId;

    const contractAddress = await dao.getAddress();

    for (const log of receipt.logs) {

        if (
            log.address.toLowerCase() !==
            contractAddress.toLowerCase()
        ) {
            continue;
        }

        const event = dao.interface.parseLog(log);

        if (event && event.name === "TransferProposed") {

            transferId = event.args.id;

            break;
        }
    }

    if (transferId === undefined) {
        throw new Error("TransferProposed event not found");
    }

    const transfer = await dao.transferProposals(transferId);

    console.log("\nTransfer proposal created");
    console.log("Transfer ID:", transferId.toString());
    console.log("Transaction hash:", tx.hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    console.log(
        "Total voting power:",
        transfer.totalVotesAtStart.toString()
    );

    console.log(
        "Required yes votes:",
        (transfer.totalVotesAtStart / 2n + 1n).toString()
    );

    console.log("Yes votes:", transfer.yesVotes.toString());
    console.log("Executed:", transfer.executed);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
