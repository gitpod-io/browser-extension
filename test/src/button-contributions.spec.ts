import { expect } from "chai";
import { after, before, describe, it } from "mocha";
import puppeteer, { Browser, Page } from "puppeteer";

import { buttonContributions, DEFAULT_HOSTS } from "./button-contributions-copy.js";

describe("Platform match tests", function () {
    let browser: Browser | undefined;
    let page: Page;

    before(async function () {
        this.timeout(30_000);
        browser = await puppeteer.launch({
            headless: "new",
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--single-process',
                '--disable-gpu'
            ]
        });
        page = await browser.newPage();
    });

    after(async function () {
        this.timeout(30_000);
        await browser?.close();
    });

    async function testHost() {
        const liveUrls = buttonContributions
            .filter(({ id }) => id !== "gh-file")
            .flatMap(({ exampleUrls }) => exampleUrls);
        for (const url of liveUrls) {
            it(`should detect the platform for ${url}`, async function () {
                await page.goto(url);

                const foundMatch = await page.evaluate(() => {
                    const resolveMetaAppName = (head: HTMLHeadElement): string | undefined => {
                        const metaApplication = head.querySelector("meta[name=application-name]");
                        const ogApplication = head.querySelector("meta[property='og:site_name']");

                        if (metaApplication) {
                            return metaApplication.getAttribute("content") || undefined;
                        } else if (ogApplication) {
                            return ogApplication.getAttribute("content") || undefined;
                        }

                        return undefined;
                    };

                    const isSiteSuitable = (): boolean => {
                        const appName = resolveMetaAppName(document.head);
                        if (!appName) {
                            return false;
                        }
                        const allowedApps = ["GitHub", "GitLab", "Bitbucket"];

                        return allowedApps.some((app) => appName.includes(app));
                    };

                    return isSiteSuitable();
                });
                expect(foundMatch, `Expected to find a match for '${url}'`).to.be.true;
            }).timeout(30_000);
        }
    }

    testHost();
});

describe("Query Selector Tests", function () {
    let browser: Browser | undefined;
    let page: Page;

    before(async function () {
        this.timeout(30_000);
        browser = await puppeteer.launch({
            headless: "new",
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--single-process',
                '--disable-gpu'
            ]
        });
        page = await browser.newPage();
    });

    after(async function () {
        this.timeout(30_000);
        await browser?.close();
    });

    async function resolveSelector(page: Page, selector: string) {
        if (selector.startsWith("xpath:")) {
            return (await page.$x(selector.slice(6)))[0] || null;
        } else {
            return page.$(selector);
        }
    }

    async function testContribution(url: string, id: string) {
        await page.goto(url);
        let foundMatch = false;
        for (const contr of buttonContributions) {
            if (typeof contr.match === "object" && !contr.match.test(url)) {
                continue;
            }
            const element = await resolveSelector(page, contr.selector);
            if (contr.id === id) {
                expect(element, `Expected '${id}' to match on ${url}`).to.not.be.null;
                foundMatch = true;
            } else {
                if (contr.exampleUrls.length === 0) return true;
                expect(element, `Did not expect '${contr.id}' to match on ${url}`).to.be.null;
            }
        }
        expect(foundMatch, `Expected to find a match for '${id}' on ${url}`).to.be.true;
    }

    for (const contribution of buttonContributions) {
        for (const url of contribution.exampleUrls) {
            if (contribution.id === "gh-file") {
                it(`finds the GitHub file toolbar on the live page at ${url}`, async function () {
                    let response = await page.goto(url, { waitUntil: "domcontentloaded" });
                    if (response?.status() === 503) {
                        response = await page.reload({ waitUntil: "domcontentloaded" });
                    }
                    const status = response?.status();
                    expect(status, "Expected GitHub to serve the file page").to.equal(200);
                    const loadedUrl = new URL(page.url());
                    expect(DEFAULT_HOSTS).to.include(loadedUrl.host);
                    expect(loadedUrl.pathname).to.equal(new URL(url).pathname);
                    await page.waitForSelector(contribution.selector, { visible: true });
                }).timeout(30_000);
                continue;
            }

            if (contribution.id === "bb-commits") {
                it(`finds the Bitbucket Cloud commits toolbar on ${url}`, async function () {
                    await page.goto(url);
                    await page.waitForSelector(contribution.selector, { visible: true });
                    expect(await page.$$(contribution.selector)).to.have.length(1);
                }).timeout(30_000);
                continue;
            }

            it(`url (${url}) should only match '${contribution.id}'`, async function () {
                await testContribution(url, contribution.id);
            }).timeout(5000);
        }
    }
});

describe("GitHub repository anchor selector", function () {
    let browser: Browser | undefined;
    let page: Page;

    before(async function () {
        this.timeout(30_000);
        browser = await puppeteer.launch({
            headless: "new",
            args: ["--no-sandbox", "--disable-setuid-sandbox"],
        });
        page = await browser.newPage();
    });

    after(async function () {
        this.timeout(30_000);
        await browser?.close();
    });

    async function expectRepositoryAnchor(markup: string) {
        await page.setContent(markup);
        const contribution = buttonContributions.find(({ id }) => id === "gh-repo");
        expect(contribution).to.not.be.undefined;

        const matches = await page.$x(contribution!.selector.slice("xpath:".length));
        expect(matches).to.have.length(1);
    }

    it("matches the server-rendered repository page", async function () {
        await expectRepositoryAnchor(`
            <div class="repository-content">
                <div><button><svg class="octicon octicon-code"></svg><span>Code</span></button></div>
            </div>
        `);
    });

    it("matches the client-rendered repository page without the repository-content wrapper", async function () {
        await expectRepositoryAnchor(`
            <main>
                <div><button><svg class="octicon octicon-code"></svg><span>Code</span></button></div>
            </main>
        `);
    });
});
