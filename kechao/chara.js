/* tools/make.js が kechao.json から作ったファイル */
window.CHARA = {
  "id": "kechao",
  "name": "けちゃお",
  "color": "#f27ab4",
  "hand": "#fb79bb",
  "food": {
    "name": "ガパオライス",
    "image": null
  },
  "voice": 1.1,
  "model": {
    "src": "kechao.model.json",
    "height": 1,
    "rig": {
      "body": [
        0,
        0.15,
        0.1
      ],
      "parts": [
        {
          "name": "armL",
          "pivot": [
            -0.34,
            0.33,
            0.14
          ],
          "rest": [
            0,
            0,
            1.4
          ],
          "box": {
            "min": [
              -1,
              0.24,
              -0.02
            ],
            "max": [
              -0.28,
              0.52,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.15,
              0.1
            ],
            "r": [
              0.4,
              0.5,
              0.31
            ],
            "pad": 0.01
          },
          "soft": 0.025
        },
        {
          "name": "armR",
          "pivot": [
            0.34,
            0.33,
            0.14
          ],
          "rest": [
            0,
            0,
            -1.4
          ],
          "box": {
            "min": [
              0.28,
              0.24,
              -0.02
            ],
            "max": [
              1,
              0.52,
              1
            ]
          },
          "out": {
            "c": [
              0,
              0.15,
              0.1
            ],
            "r": [
              0.4,
              0.5,
              0.31
            ],
            "pad": 0.01
          },
          "soft": 0.025
        },
        {
          "name": "wingL",
          "pivot": [
            -0.08,
            0.45,
            -0.12
          ],
          "box": {
            "min": [
              -1,
              0.22,
              -1
            ],
            "max": [
              -0.06,
              0.72,
              0
            ]
          },
          "out": {
            "c": [
              0,
              0.15,
              0.1
            ],
            "r": [
              0.4,
              0.5,
              0.31
            ],
            "pad": 0.012
          },
          "soft": 0.03
        },
        {
          "name": "wingR",
          "pivot": [
            0.08,
            0.45,
            -0.12
          ],
          "box": {
            "min": [
              0.06,
              0.22,
              -1
            ],
            "max": [
              1,
              0.72,
              0
            ]
          },
          "out": {
            "c": [
              0,
              0.15,
              0.1
            ],
            "r": [
              0.4,
              0.5,
              0.31
            ],
            "pad": 0.012
          },
          "soft": 0.03
        },
        {
          "name": "top",
          "pivot": [
            0,
            0.68,
            0.05
          ],
          "box": {
            "min": [
              -1,
              0.64,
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
              0.15,
              0.1
            ],
            "r": [
              0.4,
              0.5,
              0.31
            ],
            "pad": 0.004
          },
          "soft": 0.02
        },
        {
          "name": "tail",
          "pivot": [
            0.04,
            0.3,
            -0.3
          ],
          "box": {
            "min": [
              -1,
              -1,
              -1
            ],
            "max": [
              1,
              1,
              -0.3
            ]
          },
          "soft": 0.02
        }
      ]
    },
    "face": "kechao.face.json"
  },
  "fight": "magic",
  "weapon": null,
  "shot": null,
  "pace": "full",
  "trial": false
};
