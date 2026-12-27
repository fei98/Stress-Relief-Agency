// Older Android WebViews may implement WebGL 2 but lack Canvas roundRect.
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x,y,w,h,radii=0) {
    const sizes = Array.isArray(radii) ? radii : [radii];
    const limit = Math.min(Math.abs(w),Math.abs(h))/2;
    const [a,b,c,d] = [0,1,2,3].map(i => Math.min(limit, sizes[i] ?? sizes[i%2] ?? sizes[0]));
    this.moveTo(x+a,y);
    this.arcTo(x+w,y,x+w,y+h,b);
    this.arcTo(x+w,y+h,x,y+h,c);
    this.arcTo(x,y+h,x,y,d);
    this.arcTo(x,y,x+w,y,a);
    this.closePath();
  };
}
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function (...items) {
    this.textContent = '';
    this.append(...items);
  };
}
