
const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
   
    if (
        network.name !== "localdao" &&
        network.name !== "hoodi"
    ) {
        throw new Error("Unsupported network");
    }

    const currentNetwork = await ethers.provider.getNetwork();

    const expectedChainId =
        network.name === "hoodi" ? 560048n : 31337n;

    if (currentNetwork.chainId !== expectedChainId) {
        throw new Error("Chain ID mismatch");
    }

    // Защита от случайного повторного деплоя в Hoodi
    const deploymentFile = path.join(
        __dirname,
        "..",
        "deployments",
        `${network.name}.json`
    );

    if (
        network.name === "hoodi" &&
        fs.existsSync(deploymentFile)
    ) {
        throw new Error("Hoodi deployment already exists");
    }

    const signers = await ethers.getSigners();

    let founderA;
    let founderB;
    let founderC;
    let accountD;
    let deployer;

    if (network.name === "localdao") {

        [founderA, founderB, founderC, accountD] = signers;

        deployer = founderB;

    } else {

        founderA = {
            address: "0x088a14526c99C997D9A66CFf781B3e472a084bFB"
        };

        founderB = {
            address: "0x2FCde1FC8eb0FFCEda51414AbcD557BBae970826"
        };

        founderC = {
            address: "0xBB80b53b5C0Df02aEEd4462dfb9b3Aa4d7ddD69e"
        };

        accountD = {
            address: "0x0A6F7fA1F6aE270f61C5B562B767aEB7Fa3F38b2"
        };

        deployer = signers.find(
            signer =>
                signer.address.toLowerCase() ===
                founderB.address.toLowerCase()
        );

        if (!deployer) {
            throw new Error("Participant B signer is not available");
        }
    }

    const founders = [
        founderA.address,
        founderB.address,
        founderC.address
    ];

    const initialVotes = [100, 100, 100];

    console.log("Network:", network.name);
    console.log("Deployer:", deployer.address);

    const balance = await ethers.provider.getBalance(
        deployer.address
    );

    console.log(
        "Deployer balance:",
        ethers.formatEther(balance),
        "ETH"
    );

    const SimpleDAO = await ethers.getContractFactory(
        "SimpleDAO",
        deployer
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

    const file = path.join(
    directory,
    `${network.name}.json`
    );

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
