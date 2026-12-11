/* tools/make.js が imori.json から作ったファイル */
window.CHARA = {
  "id": "imori",
  "name": "いもり王子",
  "color": "#f2c230",
  "hand": "#fbe5a1",
  "food": {
    "name": "からい つけめん",
    "image": null
  },
  "voice": 1,
  "model": {
    "src": "imori.model.json",
    "height": 1,
    "rig": {
      "body": [
        0,
        0.3,
        0
      ],
      "parts": [
        {
          "name": "legL",
          "pivot": [
            -0.11,
            0.12,
            0
          ],
          "box": {
            "min": [
              -1,
              -0.1,
              -1
            ],
            "max": [
              -0.005,
              0.128,
              1
            ]
          },
          "soft": 0.03
        },
        {
          "name": "legR",
          "pivot": [
            0.11,
            0.12,
            0
          ],
          "box": {
            "min": [
              0.005,
              -0.1,
              -1
            ],
            "max": [
              1,
              0.128,
              1
            ]
          },
          "soft": 0.03
        },
        {
          "name": "armL",
          "pivot": [
            -0.33,
            0.4,
            0
          ],
          "box": {
            "min": [
              -1,
              0.15,
              -1
            ],
            "max": [
              -0.2,
              0.48,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.487,
              0
            ],
            "r": [
              0.37,
              0.37,
              0.352
            ],
            "pad": 0.018
          },
          "soft": 0.025
        },
        {
          "name": "armR",
          "pivot": [
            0.33,
            0.4,
            0
          ],
          "box": {
            "min": [
              0.2,
              0.15,
              -1
            ],
            "max": [
              1,
              0.48,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.487,
              0
            ],
            "r": [
              0.37,
              0.37,
              0.352
            ],
            "pad": 0.018
          },
          "soft": 0.025
        },
        {
          "name": "top",
          "pivot": [
            0,
            0.82,
            0
          ],
          "box": {
            "min": [
              -1,
              0.74,
              -1
            ],
            "max": [
              1,
              2,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.487,
              0
            ],
            "r": [
              0.37,
              0.37,
              0.352
            ],
            "pad": 0.004
          },
          "soft": 0.02
        }
      ]
    },
    "face": "imori.face.json"
  },
  "fight": "both",
  "weapon": null,
  "shot": null,
  "pace": "full",
  "trial": false
};
