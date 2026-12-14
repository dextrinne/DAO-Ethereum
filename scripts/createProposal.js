
const { getDao } = require("./lib/dao");

async function main() {

    const actor = process.env.DAO_ACTOR || "B";

    const { dao } = await getDao(actor);

    const description =
        process.env.DAO_DESCRIPTION ||
        "Выбор направления развития DAO";

    const options = process.env.DAO_OPTIONS
        ? JSON.parse(process.env.DAO_OPTIONS)
        : [
            "Разработка веб-интерфейса",
            "Улучшение смарт-контракта",
            "Подготовка документации"
        ];

    const duration = Number(
        process.env.DAO_DURATION || "3600"
    );

    if (
        !Array.isArray(options) ||
        options.length < 2 ||
        options.some(item =>
            typeof item !== "string" || !item.trim()
        )
    ) {
        throw new Error("At least two valid options required");
    }

    if (!Number.isSafeInteger(duration) || duration <= 0) {
        throw new Error("Invalid voting duration");
    }

    console.log("Creator:", actor);
    console.log("Description:", description);
    console.log("Duration:", duration, "seconds");

    const tx = await dao.createProposal(
        description,
        options,
        duration
    );

    const receipt = await tx.wait();

    let proposalId;

    for (const log of receipt.logs) {

        if (
            log.address.toLowerCase() !==
            (await dao.getAddress()).toLowerCase()
        ) {
            continue;
        }

        const event = dao.interface.parseLog(log);

        if (event && event.name === "ProposalCreated") {

            proposalId = event.args.id;

            break;
        }
    }

    if (proposalId === undefined) {
        throw new Error("ProposalCreated event not found");
    }

    const proposal = await dao.getProposal(proposalId);

    console.log("\nProposal created");
    console.log("Proposal ID:", proposalId.toString());
    console.log("Transaction hash:", tx.hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    console.log(
        "Deadline:",
        new Date(
            Number(proposal.deadline) * 1000
        ).toISOString()
    );

    console.log(
        "Eligible voters:",
        proposal.totalVotersAtStart.toString()
    );

    console.log("\nVoting options:");

    for (let i = 0; i < proposal.options.length; i++) {

        console.log(
            i,
            proposal.options[i],
            "Votes:",
            proposal.voteCounts[i].toString()
        );
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
