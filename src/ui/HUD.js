export class HUD {
  constructor() {
    this.speed = document.getElementById("speed");
    this.gear = document.getElementById("gear");
    this.location = document.getElementById("location");
    this.startScreen = document.getElementById("start-screen");
    this.pauseScreen = document.getElementById("pause-screen");
    this.error = document.getElementById("fatal-error");
  }

  setStarted(started) {
    this.startScreen.classList.toggle("hidden", started);
  }

  setPaused(paused) {
    this.pauseScreen.classList.toggle("hidden", !paused);
  }

  update(car, locationLabel) {
    const speed = car.getSpeedKmh();
    this.speed.textContent = String(Math.round(Math.abs(speed)));
    this.gear.textContent = speed > 0.7 ? "D • DRIVE" : speed < -0.7 ? "R • REVERSE" : "N • STOPPED";
    this.location.textContent = locationLabel;
  }

  showError(error) {
    this.error.textContent = `Unable to start the 3D game. ${error?.message || error || "Check WebGL support and your internet connection."}`;
    this.error.classList.remove("hidden");
  }
}
