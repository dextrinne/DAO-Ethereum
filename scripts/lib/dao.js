
const { ethers, network, artifacts } = require("hardhat");

const fs = require("fs");
const path = require("path");

async function getDeployment() {

    if (
         network.name !== "localdao" &&
         network.name !== "hoodi"
    ) {
    throw new Error("Unsupported network");
    }

    const file = path.join(
        __dirname,
        "..",
        "..",
        "deployments",
        `${network.name}.json`
    );

    if (!fs.existsSync(file)) {
        throw new Error("Deploy the contract first");
    }

    const deployment = JSON.parse(
        fs.readFileSync(file, "utf8")
    );

    const currentNetwork = await ethers.provider.getNetwork();

    if (currentNetwork.chainId !== BigInt(deployment.chainId)) {
        throw new Error("Chain ID mismatch");
    }

    const code = await ethers.provider.getCode(
        deployment.contractAddress
    );

    if (code === "0x") {
        throw new Error("Contract not found. Deploy again");
    }

    const receipt = await ethers.provider.getTransactionReceipt(
        deployment.transactionHash
    );

    if (
        !receipt ||
        receipt.status !== 1 ||
        receipt.contractAddress !== deployment.contractAddress
    ) {
        throw new Error("Deployment transaction not found");
    }

    return deployment;
}

async function getSigner(deployment, name) {

    const participant = deployment.participants.find(
        item => item.name === name
    );

    if (!participant) {
        throw new Error(`Unknown participant: ${name}`);
    }

    const signers = await ethers.getSigners();

    const signer = signers.find(
        item =>
            item.address.toLowerCase() ===
            participant.address.toLowerCase()
    );

    if (!signer) {
        throw new Error(`Signer not available: ${name}`);
    }

    return signer;
}

async function getDao(actor = null) {

    const deployment = await getDeployment();

    let dao;

    if (actor) {

        const signer = await getSigner(deployment, actor);

        dao = await ethers.getContractAt(
            "SimpleDAO",
            deployment.contractAddress,
            signer
        );

    } else {

          const artifact = await artifacts.readArtifact(
                 "SimpleDAO"
           );

           dao = new ethers.Contract(
                  deployment.contractAddress,
                  artifact.abi,
                  ethers.provider
           );
       }

    return { dao, deployment };
}

function getUint(name) {

    const value = process.env[name];

    if (!value || !/^\d+$/.test(value)) {
        throw new Error(`Invalid parameter: ${name}`);
    }

    return BigInt(value);
}

module.exports = {
    getDeployment,
    getSigner,
    getDao,
    getUint
};
