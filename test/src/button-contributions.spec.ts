import { expect } from "chai";
import { after, before, describe, it } from "mocha";
import puppeteer, { Browser, Page } from "puppeteer";

import { buttonContributions, DEFAULT_HOSTS } from "./button-contributions-copy.js";

describe("Provider toolbar selectors", function () {
    this.timeout(30_000);
    let browser: Browser | undefined;
    let page: Page;

    before(async function () {
        browser = await puppeteer.launch({
            headless: "new",
            args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
        });
        page = await browser.newPage();
    });

    after(async function () {
        await browser?.close();
    });

    for (const { id, selector, exampleUrls } of buttonContributions) {
        for (const url of exampleUrls) {
            it(`finds the '${id}' toolbar at ${url}`, async function () {
                let response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 8_000 });
                if (response?.status() === 503) {
                    response = await page.reload({ waitUntil: "domcontentloaded", timeout: 8_000 });
                }
                expect(response?.status(), `Expected the provider to serve ${url}`).to.equal(200);

                const expectedUrl = new URL(url);
                const loadedUrl = new URL(page.url());
                expect(DEFAULT_HOSTS).to.include(loadedUrl.host);
                expect(loadedUrl.origin).to.equal(expectedUrl.origin);
                expect(loadedUrl.pathname).to.equal(expectedUrl.pathname);

                const options = { visible: true, timeout: 10_000 };
                if (selector.startsWith("xpath:")) {
                    const xpath = selector.slice("xpath:".length);
                    await page.waitForXPath(xpath, options);
                    expect(await page.$x(xpath)).to.have.length(1);
                } else {
                    await page.waitForSelector(selector, options);
                    expect(await page.$$(selector)).to.have.length(1);
                }
            });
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
