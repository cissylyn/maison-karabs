import { firebaseDb, firebaseReady } from './firebase-config.js';
import { collection, limit, onSnapshot, orderBy, query } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.site-header');
    const navMenu = document.querySelector('.nav-menu');
    const menuToggle = document.querySelector('.mobile-menu-toggle');
    const scrollTop = document.getElementById('scrollTop');
    const scrollProgress = document.getElementById('scrollProgress');
    const assetBase = document.body.dataset.assetBase || 'assets';

    const updateScrollUi = () => {
        const scrollY = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;

        header?.classList.toggle('scrolled', scrollY > 32);
        scrollTop?.classList.toggle('visible', scrollY > 500);

        if (scrollProgress) {
            scrollProgress.style.width = `${Math.min(progress, 100)}%`;
        }
    };

    menuToggle?.addEventListener('click', () => {
        navMenu?.classList.toggle('active');
        menuToggle.classList.toggle('active');
    });

    document.querySelectorAll('.nav-link, .nav-book').forEach((link) => {
        link.addEventListener('click', () => {
            navMenu?.classList.remove('active');
            menuToggle?.classList.remove('active');
        });
    });

    scrollTop?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -70px 0px' });

    document.querySelectorAll('.reveal').forEach((element, index) => {
        element.style.transitionDelay = `${Math.min(index * 0.04, 0.32)}s`;
        revealObserver.observe(element);
    });

    document.querySelectorAll('.stagger-reveal').forEach((element, index) => {
        element.style.animationDelay = `${index * 0.1}s`;
    });

    const shopGrid = document.querySelector('[data-product-grid="shop"]');
    const featuredGrid = document.querySelector('.featured-grid');

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatPrice(value) {
        const numericValue = Number(value);
        if (Number.isFinite(numericValue)) {
            return numericValue.toLocaleString('en-US', { maximumFractionDigits: 2 });
        }
        return escapeHtml(value);
    }

    function observeRenderedCards(containerSelector) {
        const container = document.querySelector(containerSelector);
        if (!container) return;

        container.querySelectorAll('.reveal').forEach((element, index) => {
            element.style.transitionDelay = `${Math.min(index * 0.04, 0.32)}s`;
            revealObserver.observe(element);
        });

        container.querySelectorAll('.stagger-reveal').forEach((element, index) => {
            element.style.animationDelay = `${index * 0.1}s`;
            revealObserver.observe(element);
        });
    }

    function renderShopItems(items) {
        if (!shopGrid) return;

        if (!items.length) {
            shopGrid.innerHTML = '<div class="catalog-empty">No items uploaded yet.</div>';
            return;
        }

        shopGrid.innerHTML = items.map((item, index) => {
            const name = escapeHtml(item.name || item.title || 'Untitled Piece');
            const imageUrl = escapeHtml(item.imageUrl || '');
            const price = escapeHtml(item.price || 'Price on request');
            const size = escapeHtml(item.size || 'Size available');
            const badge = index % 9 === 0 ? '<span class="item-badge">New</span>' : '';

            return `
                <article class="collection-item product-card reveal stagger-reveal">
                    <div class="collection-image">
                        <img src="${imageUrl}" alt="${name}">
                        ${badge}
                        <a class="collection-overlay" href="#"><span>Shop Now</span></a>
                    </div>
                    <div class="collection-info">
                        <h4>${name}</h4>
                        <p class="price">${price}</p>
                        <p class="item-size">Size: ${size}</p>
                    </div>
                </article>
            `;
        }).join('');

        observeRenderedCards('[data-product-grid="shop"]');
    }

    function renderFeaturedItems(items) {
        if (!featuredGrid) return;

        if (!items.length) {
            featuredGrid.innerHTML = `
                <a href="shop.html" class="featured-view-all-card reveal" aria-label="See all collection and new clothes">
                    <span class="featured-view-all-arrow" aria-hidden="true">&rarr;</span>
                    <span class="featured-view-all-title">See All Collection</span>
                    <span class="featured-view-all-subtitle">New Clothes</span>
                </a>
            `;
            return;
        }

        const cards = items.slice(0, 6).map((item) => {
            const name = escapeHtml(item.name || item.title || 'Untitled Piece');
            const imageUrl = escapeHtml(item.imageUrl || '');
            const price = escapeHtml(item.price || 'Price on request');
            const size = escapeHtml(item.size || 'Size available');

            return `
                <article class="featured-card product-card reveal">
                    <div class="featured-media">
                        <img src="${imageUrl}" alt="${name}">
                        <button class="featured-btn">Shop Now</button>
                    </div>
                    <div class="featured-info">
                        <h3>${name}</h3>
                        <p class="price">${price}</p>
                        <p class="item-size">Size: ${size}</p>
                    </div>
                </article>
            `;
        }).join('');

        featuredGrid.innerHTML = `${cards}
            <a href="shop.html" class="featured-view-all-card reveal" aria-label="See all collection and new clothes">
                <span class="featured-view-all-arrow" aria-hidden="true">&rarr;</span>
                <span class="featured-view-all-title">See All Collection</span>
                <span class="featured-view-all-subtitle">New Clothes</span>
            </a>
        `;

        observeRenderedCards('.featured-grid');
    }

    if (firebaseReady && firebaseDb) {
        const clothesCollection = collection(firebaseDb, 'clothes');

        if (shopGrid) {
            const shopQuery = query(clothesCollection, orderBy('createdAt', 'desc'));
            onSnapshot(shopQuery, (snapshot) => {
                const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                if (items.length) {
                    renderShopItems(items);
                }
            }, (error) => {
                console.warn('Firestore shop feed unavailable:', error);
            });
        }

        if (featuredGrid) {
            const featuredQuery = query(clothesCollection, orderBy('createdAt', 'desc'), limit(6));
            onSnapshot(featuredQuery, (snapshot) => {
                const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                if (items.length) {
                    renderFeaturedItems(items);
                }
            }, (error) => {
                console.warn('Firestore featured feed unavailable:', error);
            });
        }
    }

    document.querySelectorAll('[data-design-grid]').forEach((grid) => {
        const designImages = [
            { file: 'cissylyn.png', title: 'Maison Muse' },
            { file: 'clods.jpg', title: 'Quiet Contour' },
            { file: 'green.jpg', title: 'Emerald Poise' },
            { file: 'image3.jpg', title: 'Atelier Light' },
            { file: 'image3.png', title: 'Soft Form' },
            { file: 'jumpsuit.jpg', title: 'Modern Silhouette' },
            { file: 'model 2.png', title: 'Refined Ease' },
            { file: 'model one.png', title: 'Portrait Study' },
            { file: 'train.jpg', title: 'Evening Drama' }
        ];

        grid.innerHTML = designImages.map((item, index) => `
            <article role="article" aria-label="${item.title} — Maison de Karabs" class="design-card reveal" style="background-image: url('${encodeURI(`${assetBase}/designimages/${item.file}`)}'); transition-delay: ${index * 0.08}s">
                <div class="design-overlay">
                    <div class="kicker">Timeless Elegance</div>
                    <h3>${item.title}</h3>
                    <span class="design-card-line" aria-hidden="true"></span>
                    <div class="brand">Maison de Karabs</div>
                </div>
            </article>
        `).join('');

        grid.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));
    });

    window.addEventListener('scroll', updateScrollUi, { passive: true });
    updateScrollUi();

    /* Adjust hero focal point dynamically based on image and viewport dimensions */
    (function () {
        const hero = document.querySelector('.catalog-hero');
        const heroImg = document.querySelector('.catalog-hero-img');
        let resizeTimer = null;

        function setHeroPos(pct) {
            if (!hero) return;
            const clamped = Math.max(6, Math.min(92, Math.round(pct)));
            hero.style.setProperty('--hero-pos', `${clamped}%`);
            if (heroImg) heroImg.style.objectPosition = `center ${clamped}%`;
        }

        function adjustHero() {
            if (!heroImg || !heroImg.naturalWidth) return setHeroPos(50);
            const vh = window.innerHeight;
            const vw = window.innerWidth;
            const imgH = heroImg.naturalHeight;
            const imgW = heroImg.naturalWidth;
            const imgRatio = imgH / imgW;
            const viewRatio = vh / vw;

            // If the source image is much taller than the viewport ratio, move focal point down
            let pct = 50;
            if (imgRatio > viewRatio) {
                pct = 50 + Math.min(40, Math.round((imgRatio - viewRatio) * 200));
            } else if (viewRatio > imgRatio) {
                // viewport taller than image — center a bit higher
                pct = 42;
            }
            setHeroPos(pct);
        }

        if (heroImg) {
            if (heroImg.complete) adjustHero();
            else heroImg.addEventListener('load', adjustHero);
        }
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(adjustHero, 120);
        });
        // run once after a short delay to handle cached images and late layout
        setTimeout(adjustHero, 200);
    })();

    /* Inquiry modal logic: open when product buttons are clicked, autofill piece name, submit via Formspree if configured */
    const inquiryModal = document.getElementById('inquiryModal');
    const inquiryForm = document.getElementById('inquiryForm');
    const inquiryPieceInput = document.getElementById('inquiryPiece');
    const inquiryPieceLabel = document.getElementById('inquiryPieceLabel');
    const inquiryClose = document.getElementById('inquiryClose');
    const inquiryCancel = document.getElementById('inquiryCancel');

    function openInquiryModal(pieceName) {
        if (!inquiryModal) return;
        inquiryPieceInput.value = pieceName || '';
        inquiryPieceLabel.textContent = `Selected Piece: ${pieceName || '—'}`;
        inquiryModal.classList.add('open');
        inquiryModal.setAttribute('aria-hidden', 'false');
        const nameInput = document.getElementById('inquiryName');
        if (nameInput) nameInput.focus();
    }

    function closeInquiryModal() {
        if (!inquiryModal) return;
        inquiryModal.classList.remove('open');
        inquiryModal.setAttribute('aria-hidden', 'true');
    }

    // Delegate clicks for product inquiry buttons and collection overlays
    document.body.addEventListener('click', (e) => {
        const target = e.target;
        // handle explicit buttons
        if (target.matches('.product-btn, .featured-btn')) {
            const card = target.closest('.product-card, .featured-card, .collection-item');
            if (!card) return;
            const titleEl = card.querySelector('.product-info h3, .featured-info h3, .collection-info h4, h3');
            const title = titleEl ? titleEl.textContent.trim() : '';
            e.preventDefault();
            openInquiryModal(title);
            return;
        }

        // handle clicks on the generated collection overlay (covers collection images)
        const overlay = target.closest('.collection-overlay');
        if (overlay) {
            const card = overlay.closest('.collection-item, .product-card, .featured-card');
            if (!card) return;
            const titleEl = card.querySelector('.collection-info h4, .product-info h3, .featured-info h3, h3');
            const title = titleEl ? titleEl.textContent.trim() : '';
            // prevent anchor navigation if it's an <a>
            if (overlay.tagName.toLowerCase() === 'a') e.preventDefault();
            openInquiryModal(title);
        }
    });

    // Close handlers
    inquiryClose?.addEventListener('click', closeInquiryModal);
    inquiryCancel?.addEventListener('click', closeInquiryModal);
    inquiryModal?.addEventListener('click', (e) => { if (e.target === inquiryModal) closeInquiryModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInquiryModal(); });

    // Form submit (uses Formspree or any action URL). Replaces form with success message on success.
    if (inquiryForm) {
        inquiryForm.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const action = inquiryForm.getAttribute('action') || '';
            const formData = new FormData(inquiryForm);
            try {
                if (action && action.includes('formspree.io')) {
                    const res = await fetch(action, { method: 'POST', body: formData, headers: { Accept: 'application/json' } });
                    if (res.ok) {
                        inquiryForm.innerHTML = '<p style="font-size:1.05rem;">Thanks — your inquiry was sent. We\'ll respond shortly.</p>';
                        setTimeout(closeInquiryModal, 1600);
                        return;
                    }
                }
                // Fallback: attempt to open mail client with prefilled message
                const name = formData.get('name') || '';
                const email = formData.get('email') || '';
                const phone = formData.get('phone') || '';
                const piece = formData.get('piece') || '';
                const message = formData.get('message') || '';
                // build raw body and encode once for use in URLs
                const mailBodyRaw = `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nPiece: ${piece}\n\nMessage:\n${message}`;
                const mailBody = encodeURIComponent(mailBodyRaw);
                const toEmail = 'musiimentacissylyn7@gmail.com';
                const subjectText = `Inquiry: ${piece}`;

                // Try opening Gmail compose in a new tab with prefilled fields (works if user is signed into Gmail)
                const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toEmail)}&su=${encodeURIComponent(subjectText)}&body=${mailBody}&tf=1`;
                // If offline, immediately fallback to mailto
                if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                    window.location.href = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subjectText)}&body=${mailBody}`;
                    return;
                }

                try {
                    // Try new tab first
                    const opened = window.open(gmailUrl, '_blank');
                    if (!opened) {
                        // Popup blocked — navigate current tab to Gmail compose instead
                        window.location.href = gmailUrl;
                    }
                } catch (err) {
                    // In case of any errors, fallback to mailto
                    window.location.href = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subjectText)}&body=${mailBody}`;
                }
            } catch (err) {
                console.error('Inquiry send failed', err);
                alert('Sorry — submitting the form failed. You can email Belkarabs@gmail.com directly.');
            }
        });
    }
});
