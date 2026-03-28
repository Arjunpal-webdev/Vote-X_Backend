const hre = require("hardhat");

async function main() {
  const ShieldVote = await hre.ethers.getContractFactory("ShieldVote");
  const shieldVote = await ShieldVote.deploy();

  await shieldVote.waitForDeployment();

  const contractAddress = await shieldVote.getAddress();
  console.log(`ShieldVote deployed to: ${contractAddress}`);

  // Auto-Start Election with candidates
  const candidates = ["Nelson Mandela", "Mahatma Gandhi", "Martin Luther King"];
  const tx = await shieldVote.startElection(candidates);
  await tx.wait();

  console.log("Election Started with candidates:", candidates);
  console.log("Update your .env with CONTRACT_ADDRESS and follow REAME to start Relayer.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
