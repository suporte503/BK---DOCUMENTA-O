import * as DOM from '../services/dom.ts';
import {scrollAndHighlightElement} from '../services/util.ts';
import {Component} from './component';

function toggleAnchorHighlighting(elementId, shouldHighlight) {
    DOM.forEach(`#page-navigation a[href="#${elementId}"]`, anchor => {
        anchor.closest('li').classList.toggle('current-heading', shouldHighlight);
    });
}

function headingVisibilityChange(entries) {
    for (const entry of entries) {
        const isVisible = (entry.intersectionRatio === 1);
        toggleAnchorHighlighting(entry.target.id, isVisible);
    }
}

function addNavObserver(headings) {
    // Setup the intersection observer.
    const intersectOpts = {
        rootMargin: '0px 0px 0px 0px',
        threshold: 1.0,
    };
    const pageNavObserver = new IntersectionObserver(headingVisibilityChange, intersectOpts);

    // observe each heading
    for (const heading of headings) {
        pageNavObserver.observe(heading);
    }
}

function highlightSearchTerms(terms) {
    const el = document.querySelector('.page-content');
    if (!el) return;

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (const node of nodes) {
        const text = node.textContent;
        const lowerText = text.toLowerCase();
        const parent = node.parentElement;
        if (!parent) continue;

        const matches = [];
        for (const term of terms) {
            const lowerTerm = term.toLowerCase();
            let idx = 0;
            while (true) {
                idx = lowerText.indexOf(lowerTerm, idx);
                if (idx === -1) break;
                matches.push({start: idx, end: idx + term.length});
                idx += term.length;
            }
        }

        if (matches.length === 0) continue;

        const fragment = document.createDocumentFragment();
        let pos = 0;

        for (const match of matches) {
            if (match.start < pos) continue;
            if (match.start > pos) {
                fragment.appendChild(document.createTextNode(text.slice(pos, match.start)));
            }
            const mark = document.createElement('mark');
            mark.className = 'search-term-highlight';
            mark.textContent = text.slice(match.start, match.end);
            fragment.appendChild(mark);
            pos = match.end;
        }

        if (pos < text.length) {
            fragment.appendChild(document.createTextNode(text.slice(pos)));
        }

        parent.replaceChild(fragment, node);
    }
}

export class PageDisplay extends Component {

    setup() {
        this.container = this.$el;
        this.pageId = this.$opts.pageId;

        window.importVersioned('code').then(Code => Code.highlight());
        this.setupNavHighlighting();

        const params = new URLSearchParams(window.location.search);
        const searchTerms = params.get('search_terms');
        if (searchTerms) {
            highlightSearchTerms(searchTerms.split(','));
            const firstMatch = document.querySelector('.page-content mark.search-term-highlight');
            if (firstMatch) {
                firstMatch.scrollIntoView({behavior: 'smooth'});
            }
        }

        // Check the hash on load
        if (window.location.hash) {
            const text = window.location.hash.replace(/%20/g, ' ').substring(1);
            this.goToText(text);
        }

        // Sidebar page nav click event
        const sidebarPageNav = document.querySelector('.sidebar-page-nav');
        if (sidebarPageNav) {
            DOM.onChildEvent(sidebarPageNav, 'a', 'click', (event, child) => {
                event.preventDefault();
                window.$components.first('tri-layout').showContent();
                const contentId = child.getAttribute('href').substr(1);
                this.goToText(contentId);
                window.history.pushState(null, null, `#${contentId}`);
            });
        }
    }

    goToText(text) {
        const idElem = document.getElementById(text);

        DOM.forEach('.page-content [data-highlighted]', elem => {
            elem.removeAttribute('data-highlighted');
            elem.style.backgroundColor = null;
        });

        if (idElem !== null) {
            scrollAndHighlightElement(idElem);
        } else {
            const textElem = DOM.findText('.page-content > div > *', text);
            if (textElem) {
                scrollAndHighlightElement(textElem);
            }
        }
    }

    setupNavHighlighting() {
        const pageNav = document.querySelector('.sidebar-page-nav');

        // fetch all the headings.
        const headings = document.querySelector('.page-content').querySelectorAll('h1, h2, h3, h4, h5, h6');
        // if headings are present, add observers.
        if (headings.length > 0 && pageNav !== null) {
            addNavObserver(headings);
        }
    }

}
