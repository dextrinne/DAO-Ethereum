
const { ethers, network, artifacts } = require("hardhat");

async function main() {

    if (network.name !== "hoodi") {
        throw new Error("Use the hoodi network");
    }

    const provider = ethers.provider;

    const currentNetwork = await provider.getNetwork();

    if (currentNetwork.chainId !== 560048n) {
        throw new Error("Chain ID mismatch");
    }

    const founders = [
        "0x088a14526c99C997D9A66CFf781B3e472a084bFB",
        "0x2FCde1FC8eb0FFCEda51414AbcD557BBae970826",
        "0xBB80b53b5C0Df02aEEd4462dfb9b3Aa4d7ddD69e"
    ];

    const initialVotes = [100, 100, 100];

    const deployer = founders[1];

    const artifact = await artifacts.readArtifact(
        "SimpleDAO"
    );

    const factory = new ethers.ContractFactory(
        artifact.abi,
        artifact.bytecode
    );

    const transaction = await factory.getDeployTransaction(
        founders,
        initialVotes
    );

    const estimatedGas = await provider.estimateGas({
        ...transaction,
        from: deployer
    });

    const feeData = await provider.getFeeData();

    const balance = await provider.getBalance(deployer);

    console.log("Network:", network.name);
    console.log("Chain ID:", currentNetwork.chainId.toString());
    console.log("Deployer:", deployer);

    console.log(
        "Balance:",
        ethers.formatEther(balance),
        "ETH"
    );

    console.log(
        "Estimated gas:",
        estimatedGas.toString()
    );

    if (feeData.gasPrice !== null) {

        const estimatedCost =
            estimatedGas * feeData.gasPrice;

        console.log(
            "Gas price:",
            ethers.formatUnits(feeData.gasPrice, "gwei"),
            "Gwei"
        );

        console.log(
            "Estimated deployment cost:",
            ethers.formatEther(estimatedCost),
            "ETH"
        );
    }

    if (feeData.maxFeePerGas !== null) {

        const upperEstimate =
            estimatedGas * feeData.maxFeePerGas;

        console.log(
            "Max fee per gas:",
            ethers.formatUnits(
                feeData.maxFeePerGas,
                "gwei"
            ),
            "Gwei"
        );

        console.log(
            "Cost at estimated gas and max fee:",
            ethers.formatEther(upperEstimate),
            "ETH"
        );

        console.log(
            "Balance covers estimate:",
            balance >= upperEstimate
        );
    }

    console.log("\nNo transaction was sent.");
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
