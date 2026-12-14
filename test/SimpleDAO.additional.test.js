
const { expect } = require("chai");
const { ethers } = require("hardhat");

const { time } = require(
    "@nomicfoundation/hardhat-network-helpers"
);

describe("SimpleDAO - Additional tests", function () {

    let dao;
    let owner, alice, bob, charlie, dave;

    beforeEach(async function () {

        [owner, alice, bob, charlie, dave] =
            await ethers.getSigners();

        const SimpleDAO = await ethers.getContractFactory(
            "SimpleDAO"
        );

        dao = await SimpleDAO.deploy(
            [alice.address, bob.address, charlie.address],
            [100, 100, 100]
        );

        await dao.waitForDeployment();
    });

    // Вспомогательная функция передачи голосов

    async function transferVotes(from, to, amount) {

        const id = await dao.transferCount();

        await dao.connect(alice).proposeTransferVotes(
            from.address,
            to.address,
            amount
        );

        await dao.connect(alice).voteForTransfer(id, true);
        await dao.connect(bob).voteForTransfer(id, true);

        await dao.executeTransfer(id);
    }

    // Test 20

    it("Нельзя указать одинаковых учредителей", async function () {

        const SimpleDAO = await ethers.getContractFactory(
            "SimpleDAO"
        );

        await expect(
            SimpleDAO.deploy(
                [alice.address, alice.address],
                [100, 100]
            )
        ).to.be.revertedWith("Duplicate founder");
    });

    // Test 21

    it("Новый учредитель добавляется в реестр", async function () {

        await transferVotes(alice, dave, 40);

        expect(await dao.getFounderCount()).to.equal(4);

        expect(await dao.founders(3)).to.equal(dave.address);

        expect(await dao.getVotes(dave.address)).to.equal(40);

        expect(await dao.totalVotes()).to.equal(300);
    });

    // Test 22

    it("Новое голосование учитывает всех четырёх учредителей",
        async function () {

        await transferVotes(alice, dave, 40);

        await dao.connect(dave).createProposal(
            "Test",
            ["Yes", "No"],
            3600
        );

        const proposal = await dao.getProposal(0);

        expect(proposal.totalVotersAtStart).to.equal(4);

        await dao.connect(alice).vote(0, 0);
        await dao.connect(bob).vote(0, 0);
        await dao.connect(charlie).vote(0, 1);

        expect(await dao.isProposalFinished(0)).to.be.false;

        await dao.connect(dave).vote(0, 0);

        expect(await dao.isProposalFinished(0)).to.be.true;

        const result = await dao.getProposal(0);

        expect(result.voteCounts[0]).to.equal(200);
        expect(result.voteCounts[1]).to.equal(100);
        expect(result.executed).to.be.true;
    });

    // Test 23

    it("Переданные голоса нельзя повторно использовать",
        async function () {

        await dao.connect(alice).createProposal(
            "Test",
            ["Yes", "No"],
            3600
        );

        await dao.connect(alice).vote(0, 0);

        await transferVotes(alice, dave, 100);

        await expect(
            dao.connect(dave).vote(0, 0)
        ).to.be.revertedWith("No voting power");

        await dao.connect(bob).vote(0, 0);
        await dao.connect(charlie).vote(0, 1);

        const result = await dao.getProposal(0);

        expect(result.voteCounts[0]).to.equal(200);
        expect(result.voteCounts[1]).to.equal(100);

        expect(await dao.totalVotes()).to.equal(300);
    });

    // Test 24

    it("Вес голоса сохраняется после передачи голосов",
        async function () {

        await dao.connect(alice).createProposal(
            "Test",
            ["Yes", "No"],
            3600
        );

        await transferVotes(alice, dave, 40);

        expect(await dao.getVotes(alice.address)).to.equal(60);

        await dao.connect(alice).vote(0, 0);

        const result = await dao.getProposal(0);

        // Вес на момент создания предложения равен 100
        expect(result.voteCounts[0]).to.equal(100);
    });

    // Test 25

    it("Передача голосов не изменяет вес в открытом transfer",
        async function () {

        await dao.connect(alice).proposeTransferVotes(
            alice.address,
            owner.address,
            10
        );

        await dao.connect(bob).voteForTransfer(0, true);

        await transferVotes(bob, dave, 100);

        await expect(
            dao.connect(dave).voteForTransfer(0, true)
        ).to.be.revertedWith("No voting power");

        const transfer = await dao.transferProposals(0);

        expect(transfer.yesVotes).to.equal(100);

        await expect(
            dao.executeTransfer(0)
        ).to.be.revertedWith("Not enough yes votes");
    });

    // Test 26

    it("Ровно 50 процентов недостаточно для передачи голосов",
        async function () {

        const SimpleDAO = await ethers.getContractFactory(
            "SimpleDAO"
        );

        const contract = await SimpleDAO.deploy(
            [alice.address, bob.address, charlie.address],
            [150, 100, 50]
        );

        await contract.waitForDeployment();

        await contract.connect(alice).proposeTransferVotes(
            alice.address,
            dave.address,
            40
        );

        await contract.connect(alice).voteForTransfer(0, true);

        await expect(
            contract.executeTransfer(0)
        ).to.be.revertedWith("Not enough yes votes");

        await contract.connect(charlie).voteForTransfer(0, true);

        await contract.executeTransfer(0);

        expect(
            await contract.getVotes(dave.address)
        ).to.equal(40);
    });

    // Test 27

    it("Все проголосовали: предложение автоматически завершено",
        async function () {

        await dao.connect(alice).createProposal(
            "Test",
            ["Yes", "No"],
            3600
        );

        await dao.connect(alice).vote(0, 0);
        await dao.connect(bob).vote(0, 0);

        await expect(
            dao.connect(charlie).vote(0, 1)
        ).to.emit(dao, "ProposalFinished").withArgs(0, 0);

        const proposal = await dao.getProposal(0);

        expect(proposal.executed).to.be.true;

        expect(await dao.getWinningOption(0)).to.equal(0);
    });

    // Test 28

    it("Результат доступен автоматически после дедлайна",
        async function () {

        await dao.connect(alice).createProposal(
            "Test",
            ["Yes", "No"],
            100
        );

        await dao.connect(alice).vote(0, 1);

        await time.increase(101);

        expect(await dao.isProposalFinished(0)).to.be.true;

        expect(await dao.getWinningOption(0)).to.equal(1);

        await expect(
            dao.connect(bob).vote(0, 0)
        ).to.be.revertedWith("Voting ended");

        await expect(
            dao.finalizeProposal(0)
        ).to.emit(dao, "ProposalFinished").withArgs(0, 1);

        const proposal = await dao.getProposal(0);

        expect(proposal.executed).to.be.true;
    });

});
