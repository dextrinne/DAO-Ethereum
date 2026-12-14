
const { ethers } = require("ethers");
const http = require("http");

const deployment = require("../deployments/hoodi.json");
const abi = require("../abi/SimpleDAO.json");

const allowedActions = [
    "createProposal",
    "vote",
    "proposeTransferVotes",
    "voteForTransfer",
    "executeTransfer",
    "finalizeProposal"
];

function main() {

    const actor = process.env.DAO_ACTOR || "B";
    const action = process.env.DAO_ACTION;

    if (!allowedActions.includes(action)) {
        throw new Error("Unsupported DAO action");
    }

    const args = JSON.parse(
        process.env.DAO_ARGS || "[]"
    );

    if (!Array.isArray(args)) {
        throw new Error("DAO_ARGS must be an array");
    }

    const participant = deployment.participants.find(
        item => item.name === actor
    );

    if (!participant) {
        throw new Error("Unknown participant");
    }

    if (deployment.chainId !== 560048) {
        throw new Error("Invalid deployment network");
    }

    const contractInterface = new ethers.Interface(abi);

    const data = contractInterface.encodeFunctionData(
        action,
        args
    );

    const transaction = {
        from: ethers.getAddress(participant.address),
        to: ethers.getAddress(deployment.contractAddress),
        data: data,
        value: "0x0"
    };

    const configuration = {
        actor: actor,
        action: action,
        args: args,
        transaction: transaction
    };

    console.log("Network: Hoodi");
    console.log("Chain ID: 560048");
    console.log("Participant:", actor);
    console.log("Action:", action);
    console.log("Arguments:", args);
    console.log("Contract:", transaction.to);
    console.log("No transaction has been sent.");

    startPage(configuration);
}

function startPage(configuration) {

    const config = JSON.stringify(configuration)
        .replace(/</g, "\\u003c");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport"
      content="width=device-width, initial-scale=1">

<title>SimpleDAO Transaction</title>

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

    h1 { color: white; }
    h2 { color: #93c5fd; }

    .item {
        padding: 14px 0;
        border-bottom: 1px solid #334155;
        overflow-wrap: anywhere;
    }

    .label {
        font-size: 13px;
        color: #94a3b8;
        margin-bottom: 6px;
    }

    button {
        width: 100%;
        padding: 15px;
        margin-top: 24px;
        border: none;
        border-radius: 10px;
        background: #2563eb;
        color: white;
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
        border-radius: 10px;
        color: #86efac;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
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

    <h1>SimpleDAO Transaction</h1>

    <p class="note">
        Ethereum Hoodi testnet.
        Signing through MetaMask.
    </p>

    <div class="item">
        <div class="label">NETWORK</div>
        Ethereum Hoodi — 560048
    </div>

    <div class="item">
        <div class="label">PARTICIPANT</div>
        <div id="actor"></div>
    </div>

    <div class="item">
        <div class="label">ACCOUNT</div>
        <div id="account"></div>
    </div>

    <div class="item">
        <div class="label">CONTRACT</div>
        <div id="contract"></div>
    </div>

    <h2>Transaction details</h2>

    <div class="item">
        <div class="label">ACTION</div>
        <div id="action"></div>
    </div>

    <div class="item">
        <div class="label">ARGUMENTS</div>
        <pre id="args"></pre>
    </div>

    <button id="submit">
        Confirm via MetaMask
    </button>

    <pre id="output">Ready for confirmation.</pre>

    <p class="note">
        Select your own Hoodi RPC in MetaMask.
        No private key is requested.
        Save the transaction hash after submission.
    </p>

</main>

<script>

    const config = ${config};
    const tx = config.transaction;

    document.getElementById("actor").textContent =
        config.actor;

    document.getElementById("account").textContent =
        tx.from;

    document.getElementById("contract").textContent =
        tx.to;

    document.getElementById("action").textContent =
        config.action;

    document.getElementById("args").textContent =
        JSON.stringify(config.args, null, 2);

    const button = document.getElementById("submit");
    const output = document.getElementById("output");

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
                    tx.from.toLowerCase()
            ) {
                throw new Error("Select the correct account");
            }

            const chainId = await wallet.request({
                method: "eth_chainId"
            });

            if (BigInt(chainId) !== 560048n) {
                throw new Error("Select Hoodi network");
            }

            output.textContent =
                "Checking transaction execution...";

            // Preliminary execution without sending a transaction.

            await wallet.request({
                method: "eth_call",
                params: [tx, "latest"]
            });

            output.textContent =
                "Confirm the transaction in MetaMask.";

            submitted = true;

            const hash = await wallet.request({
                method: "eth_sendTransaction",
                params: [tx]
            });

            output.textContent =
                "Transaction submitted:\\n" + hash;

        } catch (error) {

            output.textContent =
                error.message || String(error);

            if (!submitted || error.code === 4001) {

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
            request.headers.host !== "127.0.0.1:8089"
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

    server.listen(8089, "127.0.0.1", () => {

        console.log("\nTransaction page started");
        console.log("Open: http://127.0.0.1:8089");
        console.log("No private key is required");
    });
}

try {
    main();
} catch (error) {
    console.error(error);
    process.exitCode = 1;
}
