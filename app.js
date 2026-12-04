(() => {
  "use strict";

  const MODES = {
    imitation: {
      tabId: "tab-imitation",
      title: "1:1 Teleoperation",
      phase: "Phase 1 & 2 · Webcam → Arm",
      duration: "8.9s Demo",
      videoSrc: "videos/imitation_demo.mp4",
      explanation:
        "An external camera tracks the surgeon\u2019s hand-held instrument in real time without optical markers, using SAM2 and monocular depth to extract its 3D pose. The robot arm mirrors every motion 1:1 via inverse kinematics for intuitive laparoscopic teleoperation.",
      metrics: {
        rmse: {
          label: "3D RMSE (Phase 2 R1)",
          value: "5.33 mm",
          sub: "X 2.28 \u00b7 Y 2.14 \u00b7 Z 4.32 mm",
          tone: "cyan"
        },
        rcm: {
          label: "RCM Deviation / IK",
          value: "99.6% Valid IK",
          sub: "Workspace-clamped 1:1 arm",
          tone: "navy"
        },
        fps: {
          label: "Live Demo FPS",
          value: "16\u201318 FPS",
          sub: "r \u2265 0.979 hand-robot sync",
          tone: "cyan"
        }
      }
    },
    tracking: {
      tabId: "tab-tracking",
      title: "Autonomous IBVS + RCM",
      phase: "Phase 1 · ROS / Gazebo",
      duration: "8.4s Demo",
      videoSrc: "videos/tracking_demo.mp4",
      explanation:
        "The laparoscope tracks the surgical tool tip in the camera feed using SAM2 and steers autonomously to keep it centered inside the \u226464 px target zone. Strict Remote Center of Motion (RCM) constraints pivot the shaft at the abdominal wall incision to protect tissue.",
      metrics: {
        rmse: {
          label: "IBVS Error / Depth RMSE",
          value: "\u2264 64 px (59.7\u201363.1)",
          sub: "65\u201372% error drop \u00b7 0.58 mm mean \u0394",
          tone: "cyan"
        },
        rcm: {
          label: "Max RCM Deviation",
          value: "2.70\u20133.17 mm",
          sub: "4.31\u20137.28 s convergence time",
          tone: "navy"
        },
        fps: {
          label: "Perception FPS",
          value: "17.3 FPS",
          sub: "640\u00d7480 closed-loop Gazebo",
          tone: "cyan"
        }
      }
    },
    safezone: {
      tabId: "tab-safezone",
      title: "3D Organ Proximity Safezone",
      phase: "Prototype Safety Feature",
      duration: "7.2s Demo",
      videoSrc: "videos/safezonevideo.mp4",
      explanation:
        "This prototype safety layer estimates the live 3D distance between the instrument tip and a user-selected organ using ZoeDepth monocular depth. It raises dashboard warnings inside 8 cm and issues an automatic motion halt at 4 cm to prevent tissue collision.",
      metrics: {
        rmse: {
          label: "Depth Jitter (ZoeDepth)",
          value: "1.84 mm Std-Dev",
          sub: "0.58 mm mean \u0394 (57\u201367% less jitter)",
          tone: "cyan"
        },
        rcm: {
          label: "Safezone & RCM Limits",
          value: "8 cm Warn / 4 cm Halt",
          sub: "Trocar RCM: 3 mm damp \u00b7 8 mm halt",
          tone: "warn"
        },
        fps: {
          label: "Monitoring FPS",
          value: "17.3 FPS",
          sub: "Real-time 3D proximity overlay",
          tone: "cyan"
        }
      }
    },
    "multi-robot": {
      tabId: "tab-multi-robot",
      title: "Dual-Robot Visual Teamwork",
      phase: "Phase 2 · NVIDIA Isaac Sim",
      duration: "12.2s Demo",
      videoSrc: "videos/multi_robot_coordination.mp4",
      explanation:
        "Robot 1 mirrors the surgeon\u2019s hand-held 10 cm instrument via 1:1 Lula IK while opposing Robot 2 holds the endoscope camera. Using only its live RTX camera feed with no shared joint data, Robot 2 autonomously follows Robot 1 under 64/112 px IBVS hysteresis.",
      metrics: {
        rmse: {
          label: "R1 3D Imitation RMSE",
          value: "5.33 mm",
          sub: "99.60% valid IK \u00b7 80.0% in view",
          tone: "cyan"
        },
        rcm: {
          label: "R2 RCM Deviation",
          value: "0.33 mm mean",
          sub: "0.93 mm max (< 3 mm damp limit)",
          tone: "navy"
        },
        fps: {
          label: "Dual-Stream FPS",
          value: "6\u20138 FPS",
          sub: "Isaac Sim RTX + webcam UDP",
          tone: "cyan"
        }
      }
    }
  };

  const pillTabs = Array.from(document.querySelectorAll(".pill-tab"));
  const demoPanel = document.getElementById("demo-panel");
  const demoVideo = document.getElementById("demo-video");
  const videoLoader = document.getElementById("video-loader");
  const modePhaseChip = document.getElementById("mode-phase-chip");
  const hudModeTitle = document.getElementById("hud-mode-title");
  const hudDuration = document.getElementById("hud-duration");
  const modeExplanation = document.getElementById("mode-explanation");

  const badgeEls = {
    rmse: {
      card: document.getElementById("badge-rmse"),
      label: document.getElementById("label-rmse"),
      val: document.getElementById("val-rmse"),
      sub: document.getElementById("sub-rmse")
    },
    rcm: {
      card: document.getElementById("badge-rcm"),
      label: document.getElementById("label-rcm"),
      val: document.getElementById("val-rcm"),
      sub: document.getElementById("sub-rcm")
    },
    fps: {
      card: document.getElementById("badge-fps"),
      label: document.getElementById("label-fps"),
      val: document.getElementById("val-fps"),
      sub: document.getElementById("sub-fps")
    }
  };

  let currentMode = "imitation";

  function applyMetricTone(card, tone) {
    card.classList.remove("is-navy", "is-warn");
    if (tone === "navy") card.classList.add("is-navy");
    if (tone === "warn") card.classList.add("is-warn");
  }

  function setMode(modeKey, updateHash = true) {
    const config = MODES[modeKey];
    if (!config) return;

    currentMode = modeKey;

    pillTabs.forEach((tab) => {
      const isMatch = tab.dataset.mode === modeKey;
      tab.classList.toggle("is-active", isMatch);
      tab.setAttribute("aria-selected", String(isMatch));
      tab.tabIndex = isMatch ? 0 : -1;
    });

    demoPanel.setAttribute("aria-labelledby", config.tabId);
    modePhaseChip.textContent = config.phase;
    hudModeTitle.textContent = config.title;
    hudDuration.textContent = config.duration;
    modeExplanation.textContent = config.explanation;

    ["rmse", "rcm", "fps"].forEach((key) => {
      const m = config.metrics[key];
      const els = badgeEls[key];
      els.label.textContent = m.label;
      els.val.textContent = m.value;
      els.sub.textContent = m.sub;
      applyMetricTone(els.card, m.tone);
    });

    if (demoVideo.getAttribute("src") !== config.videoSrc) {
      videoLoader.classList.add("is-loading");
      demoVideo.pause();
      demoVideo.setAttribute("src", config.videoSrc);
      demoVideo.load();
      const playPromise = demoVideo.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Mobile browsers may pause autoplay in low-power mode; native controls remain active.
        });
      }
    }

    if (updateHash && window.location.hash !== `#${modeKey}`) {
      history.replaceState(null, "", `#${modeKey}`);
    }
  }

  demoVideo.addEventListener("loadeddata", () => {
    videoLoader.classList.remove("is-loading");
  });

  demoVideo.addEventListener("canplay", () => {
    videoLoader.classList.remove("is-loading");
  });

  demoVideo.addEventListener("error", () => {
    videoLoader.classList.remove("is-loading");
  });

  pillTabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => {
      setMode(tab.dataset.mode, true);
      tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    });

    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const nextTab = pillTabs[(idx + dir + pillTabs.length) % pillTabs.length];
        nextTab.focus();
        setMode(nextTab.dataset.mode, true);
      }
    });
  });

  // Poster Explorer Tabs (Results / Architecture / Abstract & Refs)
  const explorerTabs = Array.from(document.querySelectorAll(".explorer-tab"));
  const explorerPanels = Array.from(document.querySelectorAll(".explorer-panel"));

  explorerTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.section;
      explorerTabs.forEach((t) => {
        const active = t.dataset.section === target;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      explorerPanels.forEach((p) => {
        p.classList.toggle("is-active", p.id === `panel-${target}`);
      });
    });
  });

  // Phase 1 / Phase 2 Mini Toggles inside Results and Architecture
  document.querySelectorAll("[data-res-phase]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const phase = btn.dataset.resPhase;
      document.querySelectorAll("[data-res-phase]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.resPhase === phase);
      });
      document.getElementById("res-p1").classList.toggle("is-active", phase === "p1");
      document.getElementById("res-p2").classList.toggle("is-active", phase === "p2");
    });
  });

  document.querySelectorAll("[data-arch-phase]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const phase = btn.dataset.archPhase;
      document.querySelectorAll("[data-arch-phase]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.archPhase === phase);
      });
      document.getElementById("arch-p1").classList.toggle("is-active", phase === "p1");
      document.getElementById("arch-p2").classList.toggle("is-active", phase === "p2");
    });
  });

  // Back to Top
  const backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    backToTop.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Deep-link initialization
  const initialHash = window.location.hash.replace("#", "").toLowerCase();
  if (MODES[initialHash]) {
    setMode(initialHash, false);
  } else {
    setMode(currentMode, false);
  }
})();
