// Keep the markup independent of the selectors so these fixtures catch selector regressions.
export const contributionFixtures: Record<string, string> = {
    "gl-repo": `
        <section id="tree-holder"><div class="tree-controls"><button id="clone-dropdown">Code</button></div></section>
    `,
    "gl-repo-empty": `
        <section id="js-project-show-empty-page">
            <div><div><div>Empty repository</div><div><button>Clone</button></div></div></div>
        </section>
    `,
    "gl-merge-request": `
        <main id="content-body">
            <div class="merge-request"><div class="js-issuable-actions"><button>Merge</button></div></div>
        </main>
    `,
    "gl-issue": `
        <main id="content-body">
            <div data-testid="detail-wrapper">
                <div><div><div><button data-testid="work-item-actions-dropdown">Actions</button></div></div></div>
            </div>
        </main>
    `,
    "gh-repo": `
        <main class="repository-content">
            <div><button><svg class="octicon octicon-code"></svg><span>Code</span></button></div>
        </main>
    `,
    "gh-commit": `
        <main id="repo-content-pjax-container">
            <div><div class="commit full-commit mt-0 px-2 pt-2"><a id="browse-at-time-link">Browse files</a></div></div>
        </main>
    `,
    "gh-issue": `
        <header data-component="PH_Actions"><div><button>Issue actions</button></div></header>
    `,
    "gh-issue-new": `
        <main id="js-repo-pjax-container">
            <react-app><div><div><div><div><div><div><div>
                <div>Title</div>
                <div>Status</div>
                <div><div><button>Issue actions</button></div></div>
            </div></div></div></div></div></div></div></react-app>
        </main>
    `,
    "gh-pull": `
        <header id="partial-discussion-header"><div class="gh-header-show"><div><div>Pull request actions</div></div></div></header>
    `,
    "gh-file": `
        <header id="StickyHeader"><div><div><div class="Box-sc-g0xbh4-0 gtBUEp"><button>File actions</button></div></div></div></header>
    `,
    "bbs-repo": `
        <main id="main">
            <div class="aui-toolbar2 branch-selector-toolbar">
                <div><div class="aui-toolbar2-primary"><div><div>
                    <div><button id="branch-actions">Branches</button></div>
                </div></div></div></div>
            </div>
        </main>
    `,
    "bb-commits": `
        <main id="main"><div><div><div><div><div><div><div>
            <div>Commits</div>
            <div><div><button>Commit filters</button></div></div>
        </div></div></div></div></div></div></div></main>
    `,
};
