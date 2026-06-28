import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    // Local Hardhat node — used by docker-compose and the backend
    localhost: {
      url: "http://0.0.0.0:8545",
      chainId: 31337,
    },
    hardhat: {
      chainId: 31337,
      // Mines a block automatically for every transaction (instant confirmation)
      mining: {
        auto: true,
        interval: 0,
      },
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

export default config;
