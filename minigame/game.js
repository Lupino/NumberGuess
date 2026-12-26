const storage = require('./utils/storage');
const Controller = require('./utils/controller');
const render = require('./utils/view');

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');
const logo = wx.createImage();
const controller = new Controller(storage, redraw);
let ready = false;
let viewport;
let buttons = [];
let pressed;

function redraw() {
  ctx.setTransform(viewport.ratio, 0, 0, viewport.ratio, 0, 0);
  buttons = render(ctx, viewport, controller, ready ? logo : null);
}

function resize() {
  const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  const { windowWidth: width, windowHeight: height, pixelRatio: ratio = 1 } = info;
  const safe = info.safeArea || {};
  let capsule;
  try {
    capsule = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect();
  } catch (_) { /* Some base library versions have no capsule metrics. */ }
  const status = Math.max(safe.top || 0, info.statusBarHeight || 0);
  const top = Math.max(status, capsule && capsule.bottom > 0 ? capsule.bottom : status + 40);
  // safeArea uses screen coordinates. A shorter window may already exclude the home indicator.
  const bottom = Math.min(height, safe.bottom || height);
  const left = safe.left || 0;
  const right = Math.min(width, safe.right || width);
  viewport = { width, height, ratio, top, bottom, left, right };
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  pressed = null;
  redraw();
}

function hit(point, button) {
  return point.clientX >= button.x && point.clientX < button.x + button.w
    && point.clientY >= button.y && point.clientY < button.y + button.h;
}

function release() {
  pressed = null;
  redraw();
}

wx.onTouchStart(event => {
  if (event.touches.length !== 1) return release();
  const point = event.touches[0];
  pressed = buttons.find(button => hit(point, button));
  if (pressed) {
    pressed.id = point.identifier;
    ctx.fillStyle = 'rgba(23,47,98,.08)';
    ctx.fillRect(pressed.x, pressed.y, pressed.w, pressed.h);
  }
});
wx.onTouchEnd(event => {
  if (!pressed) return;
  const button = pressed;
  pressed = null;
  const touch = event.changedTouches.find(p => p.identifier === button.id);
  // Each action redraws synchronously, replacing hit targets before the next tap.
  if (touch && hit(touch, button)) button.action();
  else redraw();
});
if (wx.onTouchCancel) wx.onTouchCancel(release);
if (wx.onWindowResize) wx.onWindowResize(resize);
wx.onHide(() => { pressed = null; storage.save(controller.state); });
wx.onShow(resize);
resize();
logo.onload = () => { ready = true; redraw(); };
logo.src = 'logo.png';
