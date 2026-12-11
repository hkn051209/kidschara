/* tools/make.js が hiyori.json から作ったファイル */
window.CHARA = {
  "id": "hiyori",
  "name": "ぽち",
  "color": "#f5c93a",
  "hand": "#f8dc78",
  "food": {
    "name": "グミ",
    "image": null
  },
  "voice": 1,
  "model": {
    "src": "hiyori.model.json",
    "height": 1,
    "rig": {
      "body": [
        0,
        0.4,
        0
      ],
      "parts": [
        {
          "name": "legL",
          "pivot": [
            -0.155,
            0.165,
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
              0.16,
              1
            ]
          },
          "soft": 0.02
        },
        {
          "name": "legR",
          "pivot": [
            0.155,
            0.165,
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
              0.16,
              1
            ]
          },
          "soft": 0.02
        },
        {
          "name": "top",
          "pivot": [
            0,
            0.72,
            0
          ],
          "box": {
            "min": [
              -1,
              0.73,
              -1
            ],
            "max": [
              1,
              2,
              1
            ]
          },
          "soft": 0.02
        }
      ]
    },
    "face": "hiyori.face.json"
  },
  "fight": "magic",
  "weapon": null,
  "shot": "fries",
  "pace": "full",
  "trial": false
};
