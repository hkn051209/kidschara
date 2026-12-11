/* tools/make.js が penpen.json から作ったファイル */
window.CHARA = {
  "id": "penpen",
  "name": "ペンペン",
  "color": "#8ecfe8",
  "hand": "#8ecfe8",
  "food": {
    "name": "まぐろの おすし",
    "image": null
  },
  "voice": 1,
  "model": {
    "src": "penpen.model.json",
    "height": 1,
    "rig": {
      "body": [
        0,
        0.35,
        0
      ],
      "parts": [
        {
          "name": "legL",
          "pivot": [
            -0.13,
            0.05,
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
              0.045,
              1
            ]
          },
          "soft": 0.02
        },
        {
          "name": "legR",
          "pivot": [
            0.13,
            0.05,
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
              0.045,
              1
            ]
          },
          "soft": 0.02
        },
        {
          "name": "armL",
          "pivot": [
            -0.29,
            0.47,
            0
          ],
          "box": {
            "min": [
              -1,
              0.25,
              -1
            ],
            "max": [
              -0.312,
              0.53,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.37,
              0
            ],
            "r": [
              0.31,
              0.42,
              0.34
            ],
            "pad": 0.006
          },
          "soft": 0.012
        },
        {
          "name": "armR",
          "pivot": [
            0.29,
            0.47,
            0
          ],
          "box": {
            "min": [
              0.312,
              0.25,
              -1
            ],
            "max": [
              1,
              0.53,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.37,
              0
            ],
            "r": [
              0.31,
              0.42,
              0.34
            ],
            "pad": 0.006
          },
          "soft": 0.012
        }
      ]
    },
    "face": "penpen.face.json",
    "hat": {
      "src": "penpenhat.model.json",
      "center": [
        0.01609,
        0.25453,
        -0.03751
      ],
      "quaternion": [
        0.07977,
        -0.00244,
        -0.03912,
        0.99604
      ],
      "scale": 0.95,
      "position": [
        0,
        0.89,
        -0.04
      ]
    }
  },
  "fight": "magic",
  "weapon": null,
  "shot": null,
  "pace": "full",
  "trial": false
};
