/* tools/make.js が ruru.json から作ったファイル */
window.CHARA = {
  "id": "ruru",
  "name": "るる",
  "color": "#b18ae0",
  "hand": "#c98ef0",
  "food": {
    "name": "くまの グミ",
    "image": null
  },
  "voice": 1,
  "model": {
    "src": "ruru.model.json",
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
            -0.23,
            0.09,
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
              0.075,
              1
            ]
          },
          "soft": 0.02
        },
        {
          "name": "legR",
          "pivot": [
            0.23,
            0.09,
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
              0.075,
              1
            ]
          },
          "soft": 0.02
        },
        {
          "name": "wingL",
          "pivot": [
            -0.2,
            0.72,
            0
          ],
          "box": {
            "min": [
              -1,
              0.7,
              -1
            ],
            "max": [
              -0.04,
              2,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.39,
              0
            ],
            "r": [
              0.42,
              0.345,
              0.42
            ],
            "pad": 0.01
          },
          "soft": 0.03
        },
        {
          "name": "wingR",
          "pivot": [
            0.2,
            0.72,
            0
          ],
          "box": {
            "min": [
              0.04,
              0.7,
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
              0.39,
              0
            ],
            "r": [
              0.42,
              0.345,
              0.42
            ],
            "pad": 0.01
          },
          "soft": 0.03
        },
        {
          "name": "tail",
          "pivot": [
            -0.205,
            0.22,
            -0.25
          ],
          "box": {
            "min": [
              -1,
              0.17,
              -1
            ],
            "max": [
              -0.17,
              0.46,
              -0.12
            ]
          },
          "out": {
            "c": [
              0,
              0.39,
              0
            ],
            "r": [
              0.38,
              0.33,
              0.38
            ],
            "pad": 0
          },
          "soft": 0.015,
          "swing": {
            "k": 0.5,
            "add": [
              0,
              -0.15,
              0
            ]
          }
        }
      ]
    },
    "face": "ruru.face.json"
  },
  "fight": "float_weapon",
  "weapon": "spear",
  "shot": null,
  "pace": "full",
  "trial": false
};
