
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
    solidity: "0.8.24",

    networks: {
        hardhat: {},

        localhost: {
            url: "http://127.0.0.1:8545"
        },
        localdao: {
           url: "http://127.0.0.1:8546",
           chainId: 31337
        },

        sepolia: {
            url: process.env.SEPOLIA_RPC_URL || "http://127.0.0.1:8545",
            chainId: 11155111,
            accounts: process.env.PRIVATE_KEY
                ? [process.env.PRIVATE_KEY]
                : []
        },

        hoodi: {
            url: "http://127.0.0.1:8545",
            chainId: 560048,
            accounts: process.env.HOODI_PRIVATE_KEY
                ? [process.env.HOODI_PRIVATE_KEY]
                : []
        }
    }
};
