
const { getDao, getUint } = require("./lib/dao");

async function main() {

    const actor = process.env.DAO_ACTOR || "B";

    const transferId = getUint("DAO_TRANSFER_ID");

    const { dao } = await getDao(actor);

    const transfer = await dao.transferProposals(transferId);

    if (transfer.executed) {
        throw new Error("Transfer already executed");
    }

    const fromBefore = await dao.getVotes(transfer.from);
    const toBefore = await dao.getVotes(transfer.to);

    const totalBefore = await dao.totalVotes();

    console.log("Transfer ID:", transferId.toString());

    console.log(
        "Yes votes:",
        transfer.yesVotes.toString()
    );

    console.log(
        "Required votes:",
        (transfer.totalVotesAtStart / 2n + 1n).toString()
    );

    console.log("\nBefore transfer:");

    console.log("Sender votes:", fromBefore.toString());
    console.log("Recipient votes:", toBefore.toString());

    // Проверяем выполнение операции без отправки транзакции.
    // При недостатке голосов контракт вернёт ошибку.

    await dao.executeTransfer.staticCall(transferId);

    const tx = await dao.executeTransfer(transferId);

    const receipt = await tx.wait();

    const fromAfter = await dao.getVotes(transfer.from);
    const toAfter = await dao.getVotes(transfer.to);

    const totalAfter = await dao.totalVotes();

    const result = await dao.transferProposals(transferId);

    console.log("\nTransfer executed successfully");

    console.log("Transaction hash:", tx.hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    console.log("\nAfter transfer:");

    console.log("Sender votes:", fromAfter.toString());
    console.log("Recipient votes:", toAfter.toString());
    console.log("Total votes:", totalAfter.toString());

    console.log(
        "Registered founders:",
        (await dao.getFounderCount()).toString()
    );

    console.log(
        "Total voting power preserved:",
        totalBefore === totalAfter
    );

    console.log("Executed:", result.executed);
}

main().catch(error => {
    console.error(
        error.shortMessage || error.message || error
    );

    process.exitCode = 1;
});
