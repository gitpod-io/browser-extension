import { readFileSync } from "node:fs";
import { expect } from "chai";
import { after, before, describe, it } from "mocha";
import puppeteer, { Browser, Page } from "puppeteer";

import { contributionFixtures } from "./button-contribution-fixtures.js";
import { buttonContributions } from "./button-contributions-copy.js";

const contributionModule = readFileSync(new URL("./button-contributions-copy.js", import.meta.url));
const contributionModuleUrl = `data:text/javascript;base64,${contributionModule.toString("base64")}`;

describe("Button contributions", function () {
    this.timeout(30_000);

    let browser: Browser | undefined;
    let page: Page;
    let fixture: { url: string; html: string };

    before(async function () {
        browser = await puppeteer.launch({
            headless: "new",
            args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
        });
        page = await browser.newPage();
        await page.setRequestInterception(true);
        page.on("request", (request) => {
            if (request.isNavigationRequest() && request.url() === fixture?.url) {
                return request.respond({ status: 200, contentType: "text/html", body: fixture.html });
            }
            return request.abort();
        });
    });

    after(async function () {
        await browser?.close();
    });

    async function openFixture(url: string, body: string, head = "") {
        fixture = { url, html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>` };
        const response = await page.goto(url);
        expect(response?.status(), `Expected fixture response for ${url}`).to.equal(200);
    }

    async function inspectFixture() {
        return page.evaluate(async (moduleUrl) => {
            const { buttonContributions, isSiteSuitable }: typeof import("./button-contributions-copy.js") =
                await import(moduleUrl);

            const anchors = buttonContributions.flatMap(({ id, match, selector }) => {
                if (typeof match === "function" && !match()) return [];
                if (match instanceof RegExp && !match.test(window.location.href)) return [];
                const count = selector.startsWith("xpath:")
                    ? document.evaluate(selector.slice(6), document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE)
                          .snapshotLength
                    : document.querySelectorAll(selector).length;
                return count === 0 ? [] : [{ id, count }];
            });

            return { suitable: isSiteSuitable(), anchors };
        }, contributionModuleUrl);
    }

    for (const { id, application, exampleUrls } of buttonContributions) {
        for (const url of exampleUrls) {
            it(`recognizes ${url} and finds only the ${id} anchor`, async function () {
                const body = contributionFixtures[id];
                expect(body, `Missing fixture for ${id}`).to.be.a("string");
                const head =
                    application === "bitbucket-server" ? '<meta property="og:site_name" content="Bitbucket">' : "";
                await openFixture(url, body, head);
                expect(await inspectFixture()).to.deep.equal({ suitable: true, anchors: [{ id, count: 1 }] });
            });
        }
    }

    it("recognizes a self-hosted Bitbucket page from its application name", async function () {
        await openFixture(
            "https://git.example.test/projects/demo/browse",
            contributionFixtures["bbs-repo"],
            '<meta name="application-name" content="Bitbucket">',
        );
        expect(await inspectFixture()).to.deep.equal({ suitable: true, anchors: [{ id: "bbs-repo", count: 1 }] });
    });

    it("rejects an unknown host with no application metadata", async function () {
        await openFixture("https://git.example.test/projects/demo/browse", contributionFixtures["bbs-repo"]);
        expect((await inspectFixture()).suitable).to.equal(false);
    });

    it("finds the GitHub repository anchor without the repository-content wrapper", async function () {
        await openFixture(
            "https://github.com/owner/repository",
            `
            <main><div><button><svg class="octicon octicon-code"></svg><span>Code</span></button></div></main>
        `,
        );
        expect(await inspectFixture()).to.deep.equal({ suitable: true, anchors: [{ id: "gh-repo", count: 1 }] });
    });
});
