import { configVariable, defineConfig } from "hardhat/config";
import hardhatToolboxViem from "@nomicfoundation/hardhat-toolbox-viem";

// Sila's contracts: SilaAnchor (the evidence ledger's roots) and, for corridors that ask for it, TradeTrust's title
// contracts deployed unmodified from their published package. Solidity tests (unit, fuzz, invariant) run on EDR.

export default defineConfig({
  plugins: [hardhatToolboxViem],
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 10_000 }, evmVersion: "cancun" },
  },
  test: {
    solidity: {
      fuzz: { runs: 2_000 },
      invariant: { runs: 256, depth: 64, failOnRevert: false },
    },
  },
  networks: {
    localhost: { type: "http", chainType: "l1", url: "http://127.0.0.1:8545" },
    // the sandbox's test network; the deployer's key and the node are read from the environment, never kept here
    baseSepolia: { type: "http", chainType: "op", chainId: 84532, url: configVariable("BASE_SEPOLIA_RPC_URL"), accounts: [configVariable("DEPLOYER_KEY")] },
    // Polygon PoS, where CargoX records its documents, and its test network
    polygon: { type: "http", chainType: "l1", chainId: 137, url: configVariable("POLYGON_RPC_URL"), accounts: [configVariable("DEPLOYER_KEY")] },
    polygonAmoy: { type: "http", chainType: "l1", chainId: 80002, url: configVariable("POLYGON_AMOY_RPC_URL"), accounts: [configVariable("DEPLOYER_KEY")] },
  },
});
