/* ココロ寄席 ― 手触り（第十五回：docs/EXPERT_DEBATE_15.md）
 *   ・スマホの「戻る」で、いちばん上に開いているものを一枚だけ閉じる
 *   ・シートのつまみを下に引いて閉じる
 *   ・記録が消えにくくなるように、ブラウザに頼む
 * 戻るのしくみ：何かが開いているあいだだけ、履歴に「見張り」を一枚はさむ。
 * 戻る操作は見張りを外すだけなので、画面は変わらず、開いているものが閉じる。
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const ROOTS = ['sheet-root', 'stage-root', 'calm-root', 'game-root', 'hanashi-root', 'shijima-root', 'moso-root', 'shinan-root', 'hajime-root', 'kyo-root'];
    const isOpen = () => !!document.querySelector('#sheet-root .sheet-wrap:not(.closing)') || K.overlayOpen();

    // ---- 戻る ----
    // 1ファイル版（別のページの中で動く）では、外側の履歴に触れないように使わない
    if (window.KY_PWA && window.history && history.pushState) {
      const onGuard = () => !!(history.state && history.state.kyGuard);
      let url = '';      // 見張りを置いたときのアドレス
      let armed = false; // 見張りの上にいるか
      let eating = false; // 自分で片づけている最中か
      let idle = null;
      const arm = () => { if (armed || onGuard()) { armed = true; url = location.href; return; } try { history.pushState({ kyGuard: true }, '', location.href); armed = true; url = location.href; } catch (e) { /* noop */ } };
      const tidy = () => { // ボタンで閉じたあと、使われなかった見張りを片づける
        clearTimeout(idle);
        idle = setTimeout(() => { if (!isOpen() && armed && onGuard() && location.href === url) { eating = true; armed = false; history.back(); } }, 450);
      };
      const sync = () => { if (isOpen()) { clearTimeout(idle); if (!eating) arm(); } else if (armed) tidy(); };
      try { history.scrollRestoration = 'manual'; } catch (e) { /* noop */ }
      const ob = new MutationObserver(sync);
      ROOTS.forEach(id => { const el = document.getElementById(id); if (el) ob.observe(el, { childList: true, subtree: id === 'sheet-root', attributes: id === 'sheet-root', attributeFilter: id === 'sheet-root' ? ['class'] : undefined }); });
      const moved = () => {
        if (eating) { eating = false; armed = onGuard(); sync(); return; }
        if (onGuard()) { armed = true; url = location.href; sync(); return; } // 前の画面の、使われなかった見張りに着いた
        const back = armed && location.href === url;
        armed = false;
        if (back && isOpen()) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          setTimeout(sync, 0);
        }
      };
      window.addEventListener('popstate', moved);
      window.addEventListener('hashchange', () => { if (armed && location.href !== url) moved(); });
      // 再読み込みや、ページを離れる途中では、片づけない（読み込みを止めてしまうため）
      window.addEventListener('beforeunload', () => clearTimeout(idle));
      // 見張りの上で再読み込みされたら、読み終わってから片づける
      if (onGuard()) { armed = true; url = location.href; }
      if (document.readyState === 'complete') sync(); else window.addEventListener('load', sync);
    }

    // ---- つまみを引いて閉じる ----
    let drag = null;
    const root = document.getElementById('sheet-root');
    root.addEventListener('pointerdown', e => {
      const top = e.target.closest('.sheet-top');
      if (!top || e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const sheet = top.closest('.sheet'); if (!sheet) return;
      drag = { sheet, y: e.clientY, t: Date.now(), d: 0, id: e.pointerId };
      sheet.classList.add('dragging');
      try { top.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    });
    root.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.d = Math.max(0, e.clientY - drag.y);
      drag.sheet.style.transform = `translateY(${drag.d}px)`;
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { sheet, d, t } = drag; drag = null;
      sheet.classList.remove('dragging');
      const fast = d > 40 && d / Math.max(1, Date.now() - t) > 0.6;
      const close = e.type !== 'pointercancel' && (d > 110 || fast);
      sheet.style.transform = '';
      if (close) K.closeSheet();
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);

    // ---- 記録が、ブラウザに消されにくいように ----
    // Firefox は許可の窓が出るので、頼まない
    window.addEventListener('load', () => { try {
      const S = K.state();
      if (window.KY_PWA && S && S.scripts && S.scripts.length && navigator.storage && navigator.storage.persist && !/Firefox|FxiOS/.test(navigator.userAgent)) navigator.storage.persist().catch(() => {});
    } catch (e) { /* noop */ } });
  });
})();
