
const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    // At this stage, only local deployment is allowed.
    if (network.name !== "localdao") {
        throw new Error("Use the localdao network");
    }

    const [founderA, founderB, founderC, accountD] =
        await ethers.getSigners();

    const founders = [
        founderA.address,
        founderB.address,
        founderC.address
    ];

    const initialVotes = [100, 100, 100];

    console.log("Network:", network.name);
    console.log("Deployer:", founderB.address);

    // Deploy the DAO from participant B.
    const SimpleDAO = await ethers.getContractFactory(
        "SimpleDAO",
        founderB
    );

    const dao = await SimpleDAO.deploy(
        founders,
        initialVotes
    );

    await dao.waitForDeployment();

    const contractAddress = await dao.getAddress();
    const tx = dao.deploymentTransaction();
    const receipt = await tx.wait();

    console.log("\nDeployment successful");
    console.log("Contract address:", contractAddress);
    console.log("Transaction hash:", tx.hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    // Verify the initial distribution of votes.
    const participants = [
        { name: "A", address: founderA.address },
        { name: "B", address: founderB.address },
        { name: "C", address: founderC.address },
        { name: "D", address: accountD.address }
    ];

    console.log("\nInitial voting power:");

    for (const participant of participants) {
        const votes = await dao.getVotes(participant.address);

        console.log(
            participant.name,
            participant.address,
            "Votes:",
            votes.toString()
        );
    }

    const totalVotes = await dao.totalVotes();

    console.log("\nTotal votes:", totalVotes.toString());
    console.log("Proposals:", (await dao.proposalCount()).toString());
    console.log("Transfers:", (await dao.transferCount()).toString());

    // Save the deployment information.
    const deployment = {
        network: network.name,
        chainId: Number(
            (await ethers.provider.getNetwork()).chainId
        ),
        contractAddress: contractAddress,
        deployer: founderB.address,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        participants: participants,
        initialVotes: initialVotes,
        totalVotes: totalVotes.toString()
    };

    const directory = path.join(__dirname, "..", "deployments");

    fs.mkdirSync(directory, { recursive: true });

    const file = path.join(directory, "localdao.json");

    fs.writeFileSync(
        file,
        JSON.stringify(deployment, null, 2),
        "utf8"
    );

    console.log("\nDeployment saved:", file);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
