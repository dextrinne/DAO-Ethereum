
const { ethers, network, artifacts } = require("hardhat");

const http = require("http");
const fs = require("fs");
const path = require("path");

const participants = [
    {
        name: "A",
        address: "0x088a14526c99C997D9A66CFf781B3e472a084bFB"
    },
    {
        name: "B",
        address: "0x2FCde1FC8eb0FFCEda51414AbcD557BBae970826"
    },
    {
        name: "C",
        address: "0xBB80b53b5C0Df02aEEd4462dfb9b3Aa4d7ddD69e"
    },
    {
        name: "D",
        address: "0x0A6F7fA1F6aE270f61C5B562B767aEB7Fa3F38b2"
    }
];

const founders = participants
    .slice(0, 3)
    .map(item => item.address);

const initialVotes = [100, 100, 100];

const deployer = participants[1].address;

const directory = path.join(
    __dirname,
    "..",
    "deployments"
);

const deploymentFile = path.join(
    directory,
    "hoodi.json"
);

// Проверка готовности собственной ноды

async function checkNetwork() {

    if (network.name !== "hoodi") {
        throw new Error("Use the hoodi network");
    }

    const chainId = await ethers.provider.send(
        "eth_chainId",
        []
    );

    if (BigInt(chainId) !== 560048n) {
        throw new Error("Chain ID mismatch");
    }

    const block = await ethers.provider.getBlock("latest");

    const age =
        Math.floor(Date.now() / 1000) - block.timestamp;

    if (age < -15 || age > 60) {
        throw new Error("Execution node is not up to date");
    }

    const response = await fetch(
        "http://127.0.0.1:5052/eth/v1/node/syncing"
    );

    if (!response.ok) {
        throw new Error("Nimbus REST API unavailable");
    }

    const { data } = await response.json();

    if (
        data.is_syncing !== false ||
        data.is_optimistic !== false ||
        data.el_offline !== false
    ) {
        throw new Error("Consensus node is not ready");
    }

    console.log("Chain ID: 560048");
    console.log("Latest block:", block.number);
    console.log("Block age:", age, "seconds");
    console.log("Consensus node: ready");
}

// Сохранение результатов подтверждённого деплоя

async function saveDeployment(hash, artifact, expectedData) {

    if (!ethers.isHexString(hash, 32)) {
        throw new Error("Invalid transaction hash");
    }

    const provider = ethers.provider;

    const tx = await provider.getTransaction(hash);

    const receipt = await provider.getTransactionReceipt(hash);

    if (!tx || !receipt) {
        throw new Error("Transaction not found or not confirmed");
    }

    if (receipt.status !== 1) {
        throw new Error("Deployment transaction failed");
    }

    if (
        tx.from.toLowerCase() !== deployer.toLowerCase() ||
        tx.to !== null ||
        tx.value !== 0n ||
        tx.data.toLowerCase() !== expectedData.toLowerCase()
    ) {
        throw new Error("Unexpected deployment transaction");
    }

    const contractAddress = receipt.contractAddress;

    if (!contractAddress) {
        throw new Error("Contract address not found");
    }

    const code = await provider.getCode(contractAddress);

    if (
        code.toLowerCase() !==
        artifact.deployedBytecode.toLowerCase()
    ) {
        throw new Error("Contract bytecode mismatch");
    }

    const dao = new ethers.Contract(
        contractAddress,
        artifact.abi,
        provider
    );

    console.log("\nDeployment confirmed");
    console.log("Contract address:", contractAddress);
    console.log("Transaction hash:", hash);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());

    const fee = receipt.gasUsed * receipt.gasPrice;

    console.log(
        "Transaction fee:",
        ethers.formatEther(fee),
        "ETH"
    );

    console.log("\nInitial voting power:");

    const blockTag = receipt.blockNumber;

    for (let i = 0; i < participants.length; i++) {

        const participant = participants[i];

        const votes = await dao.getVotes(
            participant.address,
            { blockTag }
        );

        const expected = i < 3 ? 100n : 0n;

        if (votes !== expected) {
            throw new Error("Unexpected initial voting power");
        }

        console.log(
            participant.name,
            participant.address,
            "Votes:",
            votes.toString()
        );
    }

    const totalVotes = await dao.totalVotes({ blockTag });

    if (totalVotes !== 300n) {
        throw new Error("Unexpected total voting power");
    }

    console.log("Total votes:", totalVotes.toString());

    const deployment = {
        network: "hoodi",
        chainId: 560048,
        contractAddress: contractAddress,
        deployer: deployer,
        transactionHash: hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: receipt.gasPrice.toString(),
        transactionFeeWei: fee.toString(),
        transactionFeeETH: ethers.formatEther(fee),
        participants: participants,
        initialVotes: initialVotes,
        totalVotes: totalVotes.toString()
    };

    fs.mkdirSync(directory, { recursive: true });

    fs.writeFileSync(
        deploymentFile,
        JSON.stringify(deployment, null, 2),
        { encoding: "utf8", flag: "wx" }
    );

    console.log("\nDeployment saved:", deploymentFile);

    console.log(
        "Explorer:",
        "https://hoodi.etherscan.io/address/" + contractAddress
    );
}

// Локальная страница для подписания через MetaMask

function startPage(transaction) {

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport"
          content="width=device-width, initial-scale=1">
    <title>SimpleDAO | Hoodi Deployment</title>

    <style>
        * { box-sizing: border-box; }

        body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            background: #0f172a;
            color: #e2e8f0;
            font-family: Arial, sans-serif;
        }

        main {
            width: min(760px, 94vw);
            padding: 32px;
            background: #1e293b;
            border: 1px solid #334155;
            border-radius: 20px;
        }

        h1 { color: #ffffff; }
        h2 { color: #93c5fd; }

        .item {
            padding: 12px 0;
            border-bottom: 1px solid #334155;
            overflow-wrap: anywhere;
        }

        .label {
            color: #94a3b8;
            font-size: 13px;
            margin-bottom: 6px;
        }

        button {
            width: 100%;
            padding: 15px;
            margin-top: 24px;
            background: #2563eb;
            color: white;
            border: none;
            border-radius: 10px;
            font-size: 16px;
            cursor: pointer;
        }

        button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        pre {
            padding: 16px;
            background: #0f172a;
            color: #86efac;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            border-radius: 10px;
        }

        .note {
            color: #94a3b8;
            font-size: 14px;
            line-height: 1.6;
        }
    </style>
</head>
<body>
<main>

    <h1>SimpleDAO Deployment</h1>

    <p class="note">
        Public Ethereum testnet.
        Signing through MetaMask and your own Geth node.
    </p>

    <div class="item">
        <div class="label">NETWORK</div>
        Ethereum Hoodi — Chain ID 560048
    </div>

    <div class="item">
        <div class="label">RPC CONFIGURED IN METAMASK</div>
        http://127.0.0.1:8545
    </div>

    <div class="item">
        <div class="label">DEPLOYER</div>
        ${deployer}
    </div>

    <h2>Initial voting power</h2>

    <div class="item">Founder A: 100 votes</div>
    <div class="item">Founder B: 100 votes</div>
    <div class="item">Founder C: 100 votes</div>
    <div class="item">Participant D: 0 votes</div>

    <div class="item">
        Total voting power: 300
    </div>

    <button id="deploy">
        Deploy SimpleDAO via MetaMask
    </button>

    <pre id="output">Ready for deployment.</pre>

    <p class="note">
        Testnet only. No private key is requested.
        Save the transaction hash after submission.
    </p>

</main>

<script>

    const transaction = ${JSON.stringify(transaction)};

    const expectedAddress = "${deployer}";

    const button = document.getElementById("deploy");

    const output = document.getElementById("output");

    const storageKey = "simpledao-hoodi-deployment";

    const previous = localStorage.getItem(storageKey);

    if (previous) {

        button.disabled = true;

        output.textContent =
            "Previous deployment attempt: " + previous;
    }

    button.addEventListener("click", async function () {

        button.disabled = true;

        let submitted = false;

        try {

            const wallet = window.ethereum;

            if (!wallet || !wallet.isMetaMask) {
                throw new Error("MetaMask not detected");
            }

            const accounts = await wallet.request({
                method: "eth_requestAccounts"
            });

            if (
                !accounts.length ||
                accounts[0].toLowerCase() !==
                    expectedAddress.toLowerCase()
            ) {
                throw new Error("Select participant B");
            }

            const chainId = await wallet.request({
                method: "eth_chainId"
            });

            if (BigInt(chainId) !== 560048n) {
                throw new Error("Select Hoodi network");
            }

            output.textContent =
                "Confirm the deployment in MetaMask.";

            localStorage.setItem(storageKey, "pending");

            submitted = true;

            const hash = await wallet.request({
                method: "eth_sendTransaction",
                params: [transaction]
            });

            output.textContent =
                "Transaction submitted:\\n" + hash;

            localStorage.setItem(storageKey, hash);

        } catch (error) {

            output.textContent =
                error.message || String(error);

            if (!submitted || error.code === 4001) {

                localStorage.removeItem(storageKey);

                button.disabled = false;

            } else {

                output.textContent +=
                    "\\nCheck MetaMask activity before retrying.";
            }
        }
    });

</script>
</body>
</html>`;

    const server = http.createServer((request, response) => {

        if (
            request.method !== "GET" ||
            request.url !== "/" ||
            request.headers.host !== "127.0.0.1:8088"
        ) {

            response.writeHead(404);
            response.end("Not found");
            return;
        }

        response.writeHead(200, {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
        });

        response.end(html);
    });

    server.listen(8088, "127.0.0.1", () => {

        console.log("\nDeployment page started");

        console.log("Open: http://127.0.0.1:8088");

        console.log("Confirm deployment using MetaMask");

        console.log("No private key is required");
    });
}

async function main() {

    await checkNetwork();

    if (fs.existsSync(deploymentFile)) {
        throw new Error("Hoodi deployment already exists");
    }

    const artifact = await artifacts.readArtifact(
        "SimpleDAO"
    );

    const factory = new ethers.ContractFactory(
        artifact.abi,
        artifact.bytecode
    );

    const prepared = await factory.getDeployTransaction(
        founders,
        initialVotes
    );

    const hash = process.env.DAO_DEPLOY_TX;

    if (hash) {

        await saveDeployment(
            hash,
            artifact,
            prepared.data
        );

        return;
    }

    const transaction = {
        from: deployer,
        data: prepared.data,
        value: "0x0"
    };

    const estimatedGas =
        await ethers.provider.estimateGas(transaction);

    const feeData = await ethers.provider.getFeeData();

    const balance =
        await ethers.provider.getBalance(deployer);

    const price =
        feeData.maxFeePerGas ?? feeData.gasPrice;

    if (price === null) {
        throw new Error("Fee data unavailable");
    }

    if (balance < estimatedGas * price) {
        throw new Error("Insufficient balance");
    }

    console.log("Deployer:", deployer);
    console.log("Balance:", ethers.formatEther(balance), "ETH");
    console.log("Estimated gas:", estimatedGas.toString());

    startPage(transaction);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
