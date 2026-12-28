export class HUD {
  constructor(root) {
    this.root = root;
    this.root.insertAdjacentHTML("beforeend", [
      '<div id="hud">',
        '<div class="topline"><span class="status-dot"></span><div>',
          '<div class="location">Italia · Riviera Coast</div>',
          '<div class="sub-location" id="area-name">Amalfi coastal road</div>',
        '</div></div>',
        '<canvas id="minimap" width="300" height="300" aria-label="Road minimap"></canvas>',
        '<div class="speed-panel">',
          '<div class="speedline"><span class="speed-value" id="speed">000</span><span class="speed-unit">KM/H</span></div>',
          '<div class="gear" id="gear">D · SPORT</div>',
          '<div class="rpm-wrap"><div class="rpm-fill" id="rpm"></div></div>',
        '</div>',
        '<div class="driving-hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Drive &nbsp; <kbd>SPACE</kbd> Handbrake &nbsp; <kbd>C</kbd> Camera &nbsp; <kbd>ESC</kbd> Menu</div>',
      '</div>'
    ].join(""));

    this.speed = root.querySelector("#speed");
    this.gear = root.querySelector("#gear");
    this.rpm = root.querySelector("#rpm");
    this.areaName = root.querySelector("#area-name");
    this.minimap = root.querySelector("#minimap");
    this.context = this.minimap.getContext("2d");
    this.container = root.querySelector("#hud");
  }

  show(visible) {
    this.container.classList.toggle("visible", visible);
  }

  update(data) {
    this.speed.textContent = String(data.speedKmh).padStart(3, "0");
    this.gear.textContent = data.gear + " · " + (data.handbrake ? "HANDBRAKE" : "SPORT");
    this.rpm.style.width = data.rpm + "%";

    const t = data.nearest.t;
    if (t < 0.13) this.areaName.textContent = "Marina Piccola";
    else if (t < 0.34) this.areaName.textContent = "Costa degli Ulivi";
    else if (t < 0.58) this.areaName.textContent = "Passo di Ravello";
    else if (t < 0.8) this.areaName.textContent = "Belvedere Coast";
    else this.areaName.textContent = "Capo Sereno";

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

    context.strokeStyle = "rgba(220,224,210,.16)";
    context.lineWidth = 1;
    for (let radius = 38; radius < 145; radius += 38) {
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
    }

    context.rotate(-vehicle.group.rotation.y);
    const scale = 0.19;
    context.beginPath();
    road.samples.forEach((point, index) => {
      if (index % 3 !== 0) return;
      const x = (point.x - position.x) * scale;
      const y = (point.z - position.z) * scale;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.strokeStyle = "rgba(238,222,188,.88)";
    context.lineWidth = 5;
    context.lineCap = "round";
    context.stroke();

    context.beginPath();
    context.arc(0, 0, 7, 0, Math.PI * 2);
    context.fillStyle = "#e3b66e";
    context.fill();

    context.beginPath();
    context.moveTo(0, -18);
    context.lineTo(-6, -5);
    context.lineTo(6, -5);
    context.closePath();
    context.fillStyle = "#fff4d9";
    context.fill();
    context.restore();
  }
}
