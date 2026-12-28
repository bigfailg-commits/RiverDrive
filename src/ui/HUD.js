export class HUD {
  constructor(root) {
    this.root = root;
    this.root.insertAdjacentHTML("beforeend", [
      '<div id="hud">',
        '<div class="topline"><span class="status-dot"></span><div>',
          '<div class="location">Italia · Riviera Coast</div>',
          '<div class="sub-location" id="area-name">Strada della Riviera</div>',
        '</div></div>',
        '<canvas id="minimap" width="320" height="320" aria-label="World road map"></canvas>',
        '<div class="speed-panel">',
          '<div class="speedline"><span class="speed-value" id="speed">000</span><span class="speed-unit">KM/H</span></div>',
          '<div class="gear" id="gear">D · ROAD</div>',
          '<div class="rpm-wrap"><div class="rpm-fill" id="rpm"></div></div>',
        '</div>',
        '<div class="driving-hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Drive &nbsp; <kbd>SPACE</kbd> Handbrake &nbsp; <kbd>C</kbd> Camera &nbsp; <kbd>R</kbd> Reset &nbsp; <kbd>ESC</kbd> Pause</div>',
      '</div>'
    ].join(""));

    this.speed = root.querySelector("#speed");
    this.gear = root.querySelector("#gear");
    this.rpm = root.querySelector("#rpm");
    this.areaName = root.querySelector("#area-name");
    this.minimap = root.querySelector("#minimap");
    this.context = this.minimap.getContext("2d");
    this.container = root.querySelector("#hud");
    this.lastRoad = null;
  }

  show(visible) {
    this.container.classList.toggle("visible", visible);
  }

  update(data) {
    this.speed.textContent = String(data.speedKmh).padStart(3, "0");
    this.gear.textContent = data.gear + " · " +
      (data.handbrake ? "HANDBRAKE" : data.onRoad ? "TARMAC" : "GRAVEL");
    this.rpm.style.width = data.rpm + "%";
    this.areaName.textContent = data.nearest.roadName || "Riviera Coast";
    this.drawMinimap(data.vehicle, data.road);
  }

  drawMinimap(vehicle, road) {
    const context = this.context;
    const width = this.minimap.width;
    const height = this.minimap.height;
    const position = vehicle.group.position;
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);

    context.fillStyle = "rgba(5, 15, 20, .84)";
    context.fillRect(-width / 2, -height / 2, width, height);
    context.strokeStyle = "rgba(220,224,210,.16)";
    context.lineWidth = 1;
    for (let radius = 48; radius < 152; radius += 48) {
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
    }

    context.rotate(-vehicle.group.rotation.y);
    const scale = 0.055;
    const curves = road.curves || [road.curve];
    for (let curveIndex = 0; curveIndex < curves.length; curveIndex += 1) {
      const curve = curves[curveIndex];
      context.beginPath();
      for (let sample = 0; sample <= 180; sample += 1) {
        const point = curve.getPointAt(sample / 180);
        const x = (point.x - position.x) * scale;
        const y = (point.z - position.z) * scale;
        if (sample === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = curveIndex === 0
        ? "rgba(242,224,188,.95)"
        : "rgba(191,203,191,.56)";
      context.lineWidth = curveIndex === 0 ? 4 : 2.2;
      context.lineCap = "round";
      context.stroke();
    }

    context.beginPath();
    context.arc(0, 0, 7, 0, Math.PI * 2);
    context.fillStyle = "#e3b66e";
    context.fill();
    context.beginPath();
    context.moveTo(0, -19);
    context.lineTo(-7, -4);
    context.lineTo(7, -4);
    context.closePath();
    context.fillStyle = "#fff4d9";
    context.fill();
    context.restore();
  }
}
