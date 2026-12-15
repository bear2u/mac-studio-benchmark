const report = {
  "intro": {
    "mlx-9b": "성은 텍스트로 만들었을 때 네 탑과 아치형 문이 가장 잘 살아났습니다. 이미지로 만든 드래곤은 주황색 날개가 몸에서 떨어졌고, 마녀는 두 방식 모두 얼굴이 제대로 나오지 않았습니다.",
    "mlx-2b": "텍스트로 만든 성은 문과 계단이 보이지만 옆에서 보면 탑이 떠 있습니다. 마녀와 드래곤은 주요 부품이 빠지거나 떨어져 있어 실루엣만으로 원래 모습을 짐작하기 어렵습니다.",
    "2b": "ComfyUI 원본 엔진으로 성을 한 번씩 더 만들었습니다. 같은 2B 가중치와 입력을 사용해도 MLX에서 만든 성과 지붕 모양, 탑의 배치가 달라집니다."
  },
  "prompts": {
    "mage": "An original fantasy courier witch figurine. A young adult woman with short auburn hair and expressive eyes, wearing a wide violet pointed hat with a bent tip, gold buckle and band, a short teal cape over a layered ivory tunic, a belt, and two tall brown boots. She carries a brass lantern by its loop in her right hand. A brown cross-body satchel hangs at her left hip. Standing upright with one foot forward, visible individual fingers.",
    "dragon": "An original crouching emerald green dragon monster figurine. A snarling head with two swept-back ivory horns, amber eyes and visible teeth, a long curved neck with a cream segmented belly, four stout legs with distinct ivory claws, two raised bat wings with dark green ribs and orange membranes, dorsal spines, and a long tapering tail curling around one side. Keep both wings, all four feet and tail clearly readable.",
    "castle": "A fantasy castle miniature on a square stone plinth. Four cylindrical corner towers with steep cobalt blue conical tiled roofs and gold finials, connected by warm ivory crenellated walls. A taller central square keep has a blue pyramidal roof with a red pennant. A recessed arched wooden gate with a short stone staircase faces the viewer. Narrow inset windows, individual battlements and visible masonry blocks. Show the front and right side from slightly above."
  },
  "runs": {
    "mlx-9b-castle-text": {
      "model": "9b",
      "engine": "mlx-vlm 0.8.4",
      "batch_size": 6,
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 146,
      "temperature": 0,
      "seed": null,
      "prompt_sha256": "8028523180b645b7563c62e3ab40f5d228839d212131aff9a7d60ea27cb476d8",
      "first_s": 1.4930462499978603,
      "finish": "stop",
      "stop_reason": 248046,
      "output_tokens": 2417,
      "latency_s": 56.728590165999776,
      "status": "OK",
      "error": null,
      "execute_s": 0.6472724590057624,
      "details": {
        "usage": {
          "cpu_s": 1.53
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 10,
        "program_materials": 10,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5362157499985187
      },
      "glb_bytes": 43856,
      "glb_sha256": "a32b41f0228ecf7ccc97165f3ff596ee9be3542207df81b3e4c486b4bc50a8bd",
      "triangles": 1212,
      "review": "네 탑과 파란 지붕, 아치형 문과 붉은 깃발이 선명합니다. 계단은 문 오른쪽으로 밀렸고 중앙 성채가 탑보다 낮습니다."
    },
    "mlx-9b-castle-image": {
      "model": "9b",
      "engine": "mlx-vlm 0.8.4",
      "batch_size": 6,
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 308,
      "temperature": 0,
      "seed": null,
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "first_s": 1.4930467500016675,
      "finish": "stop",
      "stop_reason": 248046,
      "output_tokens": 3450,
      "latency_s": 79.17276933299581,
      "status": "OK",
      "error": null,
      "execute_s": 0.8511464999974123,
      "details": {
        "usage": {
          "cpu_s": 4.89
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 10,
        "program_materials": 10,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.7585166670032777
      },
      "glb_bytes": 1001708,
      "glb_sha256": "5813b4a0e40ce19dad38105c4d925662d7e052e59e1828f6bee3d822f624ca93",
      "triangles": 69460,
      "review": "성벽 위의 돌출부와 탑의 창을 살렸습니다. 모서리 지붕은 금색으로 바뀌었고 문과 계단 자리에 긴 틈이 생겼습니다."
    },
    "mlx-9b-mage-text": {
      "model": "9b",
      "engine": "mlx-vlm 0.8.4",
      "batch_size": 6,
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 145,
      "temperature": 0,
      "seed": null,
      "prompt_sha256": "a8c17a6988e4eb14230ddceb27214c0002a9092879aacc7fdc6e1590cf5b545c",
      "first_s": 1.4930389159999322,
      "finish": "stop",
      "stop_reason": 248046,
      "output_tokens": 3326,
      "latency_s": 76.21418624999933,
      "status": "OK",
      "error": null,
      "execute_s": 0.8533754160016542,
      "details": {
        "usage": {
          "cpu_s": 1.91
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 22,
        "program_materials": 22,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5857664159993874
      },
      "glb_bytes": 100352,
      "glb_sha256": "919e750263fc476293e6f10cacf696637b872e10c7dc978aab0443ad9df56ecf",
      "triangles": 3356,
      "review": "모자 끝의 굴곡과 랜턴, 손가락, 가방은 구분됩니다. 머리가 빠져 모자가 옷 위에 그대로 놓이고 양팔 길이가 맞지 않습니다."
    },
    "mlx-9b-mage-image": {
      "model": "9b",
      "engine": "mlx-vlm 0.8.4",
      "batch_size": 6,
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 308,
      "temperature": 0,
      "seed": null,
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "first_s": 1.4930419160009478,
      "finish": "stop",
      "stop_reason": 248046,
      "output_tokens": 3334,
      "latency_s": 76.39146854099818,
      "status": "OK",
      "error": null,
      "execute_s": 1.2740401250048308,
      "details": {
        "usage": {
          "cpu_s": 8.33
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 9,
        "program_materials": 9,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 1.0692885419994127
      },
      "glb_bytes": 1358588,
      "glb_sha256": "ed2dd25f24dea48082c730095856231a87cd52d292a749c752e5565605f744af",
      "triangles": 75466,
      "review": "보라색 모자와 긴 옷, 부츠의 비율은 자연스럽습니다. 눈과 입이 잘 보이지 않고 랜턴은 손에서 떨어져 몸 앞에 매달렸습니다."
    },
    "mlx-9b-dragon-text": {
      "model": "9b",
      "engine": "mlx-vlm 0.8.4",
      "batch_size": 6,
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 139,
      "temperature": 0,
      "seed": null,
      "prompt_sha256": "2fd1768fc7daab1e26b58e85e6ac6cc54798d97318e0a345e1d8e9b7350bc5f0",
      "first_s": 1.493044374998135,
      "finish": "stop",
      "stop_reason": 248046,
      "output_tokens": 3203,
      "latency_s": 73.51483495799766,
      "status": "OK",
      "error": null,
      "execute_s": 0.8526083749966347,
      "details": {
        "usage": {
          "cpu_s": 1.73
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 19,
        "program_materials": 19,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5866464169957908
      },
      "glb_bytes": 156804,
      "glb_sha256": "8b9121366e407bbcbe5d949eb408773bbe10796f76f9ec93d5dd9487fb086cb5",
      "triangles": 6978,
      "review": "뿔과 발톱, 배의 띠는 보이지만 목과 다리가 원통처럼 곧습니다. 날개는 작고 옆에서 보면 꼬리와 몸통 사이가 벌어져 있습니다."
    },
    "mlx-9b-dragon-image": {
      "model": "9b",
      "engine": "mlx-vlm 0.8.4",
      "batch_size": 6,
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 308,
      "temperature": 0,
      "seed": null,
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "first_s": 1.4930457079972257,
      "finish": "stop",
      "stop_reason": 248046,
      "output_tokens": 3446,
      "latency_s": 79.05225095799688,
      "status": "OK",
      "error": null,
      "execute_s": 0.852754500003357,
      "details": {
        "usage": {
          "cpu_s": 1.86
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 12,
        "program_materials": 12,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5920417090019328
      },
      "glb_bytes": 137232,
      "glb_sha256": "8d553c686d05572a9b87d2f87dbc1ceb52753b5297b5ff5666b38c84232818e3",
      "triangles": 8252,
      "review": "두 뿔과 굽은 꼬리, 날개 색은 잘 옮겼습니다. 옆에서 보면 날개가 얇은 판이고, 뒤에서는 양쪽 모두 몸과 떨어져 있습니다."
    },
    "mlx-2b-castle-text": {
      "model": "2b",
      "engine": "mlx-vlm 0.8.4",
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 146,
      "output_tokens": 2606,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 19.130584958002146,
      "prefill_s": 0.03019216599932406,
      "decode_tok_s": 136.38462980147153,
      "stop_reason": 248046,
      "prompt_sha256": "8028523180b645b7563c62e3ab40f5d228839d212131aff9a7d60ea27cb476d8",
      "status": "OK",
      "error": null,
      "execute_s": 0.8537688330034143,
      "details": {
        "usage": {
          "cpu_s": 1.12
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 12,
        "program_materials": 12,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5838592919972143
      },
      "glb_bytes": 47516,
      "glb_sha256": "d6231daa51a1ede6557809cbf7b64cda76f0432e65618c92d9daf699d5c49455",
      "triangles": 1100,
      "review": "네 원통 탑과 파란 지붕, 붉은 문이 보입니다. 모서리 탑이 받침대에서 떠 있고 성벽이 끝까지 이어지지 않습니다."
    },
    "mlx-2b-castle-image": {
      "model": "2b",
      "engine": "mlx-vlm 0.8.4",
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 308,
      "output_tokens": 2228,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 15.841252790996805,
      "prefill_s": 0.06673879099980695,
      "decode_tok_s": 141.17709109773043,
      "stop_reason": 248046,
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "status": "OK",
      "error": null,
      "execute_s": 0.6430515839965665,
      "details": {
        "usage": {
          "cpu_s": 1.61
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 9,
        "program_materials": 9,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.555698542004393
      },
      "glb_bytes": 84132,
      "glb_sha256": "5c429cc9e67ba1da4de1e361adaa26a32bfdd4dba863ce38f9f46d28aef376d8",
      "triangles": 2920,
      "review": "중앙 성채의 높이와 네 탑의 위치는 가깝습니다. 창과 벽 장식은 사라지고 문 앞 계단은 경사판 한 장으로 바뀌었습니다."
    },
    "mlx-2b-mage-text": {
      "model": "2b",
      "engine": "mlx-vlm 0.8.4",
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 145,
      "output_tokens": 3484,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 26.14567525000166,
      "prefill_s": 0.9813554590000422,
      "decode_tok_s": 138.41025821192545,
      "stop_reason": 248046,
      "prompt_sha256": "a8c17a6988e4eb14230ddceb27214c0002a9092879aacc7fdc6e1590cf5b545c",
      "status": "OK",
      "error": null,
      "execute_s": 1.056149333002395,
      "details": {
        "usage": {
          "cpu_s": 4.09
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 9,
        "program_materials": 9,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.7812458330008667
      },
      "glb_bytes": 1091796,
      "glb_sha256": "ec0441950a9c479d4dea6f5ad5ba91b0b82eb03f2e50e483cb58158fa675e079",
      "triangles": 74614,
      "review": "눈과 입은 있지만 모자챙이 목을 둘러쌉니다. 옆에서 보면 얼굴 위 장식이 떠 있고, 랜턴은 찾기 어렵습니다."
    },
    "mlx-2b-mage-image": {
      "model": "2b",
      "engine": "mlx-vlm 0.8.4",
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 308,
      "output_tokens": 3546,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 26.686085125002137,
      "prefill_s": 1.3200517919976846,
      "decode_tok_s": 139.7538177712438,
      "stop_reason": 248046,
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "status": "OK",
      "error": null,
      "execute_s": 0.8430914170021424,
      "details": {
        "usage": {
          "cpu_s": 3.61
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 11,
        "program_materials": 11,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.7109284170001047
      },
      "glb_bytes": 1162796,
      "glb_sha256": "9168312e515ebd110a86f9b598d9fb0eb8de05454d220f534ebcc60258dcb3df",
      "triangles": 88232,
      "review": "모자와 부츠, 갈색 가방은 남았습니다. 얼굴과 손이 빠지고 양팔은 어깨에서 떨어졌습니다. 옆에서는 가방이 몸에서 멀리 떠 있습니다."
    },
    "mlx-2b-dragon-text": {
      "model": "2b",
      "engine": "mlx-vlm 0.8.4",
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 139,
      "output_tokens": 2615,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 18.661145165999187,
      "prefill_s": 0.030207832998712547,
      "decode_tok_s": 140.30426667636806,
      "stop_reason": 248046,
      "prompt_sha256": "2fd1768fc7daab1e26b58e85e6ac6cc54798d97318e0a345e1d8e9b7350bc5f0",
      "status": "OK",
      "error": null,
      "execute_s": 0.8478042499991716,
      "details": {
        "usage": {
          "cpu_s": 1.73
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 10,
        "program_materials": 10,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.6642246659976081
      },
      "glb_bytes": 297008,
      "glb_sha256": "5540f7cef5fd6609003bb10a80d1effbfe3fbb1026ff0163e16b998c35d0c2eb",
      "triangles": 16192,
      "review": "눈과 이빨, 큰 뿔은 구분됩니다. 주황색 날개가 없고 다리와 목 사이를 채워야 할 몸통이 거의 보이지 않습니다."
    },
    "mlx-2b-dragon-image": {
      "model": "2b",
      "engine": "mlx-vlm 0.8.4",
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "input_tokens": 308,
      "output_tokens": 2984,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 21.32163450000371,
      "prefill_s": 0.05936866700358223,
      "decode_tok_s": 140.29548983299,
      "stop_reason": 248046,
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "status": "OK",
      "error": null,
      "execute_s": 0.8535022500000196,
      "details": {
        "usage": {
          "cpu_s": 2.1
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 16,
        "program_materials": 16,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.634154542000033
      },
      "glb_bytes": 169344,
      "glb_sha256": "d689997aa4be10f283ce28de29d90770465e20c82b9447c504de1da5a4f3ae60",
      "triangles": 12330,
      "review": "네 발과 등의 가시는 있지만 넓은 날개막이 가는 띠로 줄었습니다. 목이 원통으로 끊기고 머리가 몸 반대쪽에 붙었습니다."
    },
    "2b-castle-text": {
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "prompt_sha256": "8028523180b645b7563c62e3ab40f5d228839d212131aff9a7d60ea27cb476d8",
      "input_tokens": 146,
      "output_tokens": 2128,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 156.5332186250016,
      "prefill_s": 0.25673987500340445,
      "decode_tok_s": 13.610493511327753,
      "stop_reason": 248046,
      "status": "OK",
      "error": null,
      "execute_s": 0.6504187079990515,
      "details": {
        "usage": {
          "cpu_s": 1.36
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 15,
        "program_materials": 15,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5202182919965708
      },
      "glb_bytes": 46148,
      "glb_sha256": "9a967ed6a8d4c199a0873c6fdf54205c9465f43bfaaa10f06cc9487d838a0a58",
      "triangles": 1072,
      "review": "네 탑이 모두 파란색이고 지붕은 두 층입니다. 문 앞 단차가 양쪽으로 갈라지고, 정면에서는 모서리 탑이 바닥에 닿지 않습니다.",
      "engine": "ComfyUI 0.49.0 / torch 2.15.0 MPS"
    },
    "2b-castle-image": {
      "header": {
        "task": "generate",
        "lang": "sand3d",
        "version": "1.x.x",
        "form": "parts",
        "joints": false
      },
      "prompt_sha256": "075f7a7361ef6c3095630c024a80f345f77d0c910c6e542d988591a597eee2a7",
      "input_tokens": 308,
      "output_tokens": 2767,
      "temperature": 0.0,
      "seed": null,
      "finish": "stop",
      "latency_s": 185.25181516699377,
      "prefill_s": 0.9058678329965915,
      "decode_tok_s": 15.004398198071442,
      "stop_reason": 248046,
      "status": "OK",
      "error": null,
      "execute_s": 0.8707702920000884,
      "details": {
        "usage": {
          "cpu_s": 2.57
        },
        "form": "parts",
        "glb_unit": "m",
        "color_bounds": [
          0,
          1
        ],
        "scene_materials": 7,
        "program_materials": 7,
        "unassigned_primitives": 0,
        "exporter": "materials",
        "latency_s": 0.5914209579932503
      },
      "glb_bytes": 645128,
      "glb_sha256": "05ec40dd852c35c462e24b2ac9fe164185ac117253e100ef6e3f0a95e89a9786",
      "triangles": 43360,
      "review": "네 탑과 중앙 건물의 파란 지붕, 아치형 문이 또렷합니다. 탑을 잇는 성벽이 사라지고 문 앞 계단은 받침대 아래로 내려갔습니다.",
      "engine": "ComfyUI 0.49.0 / torch 2.15.0 MPS"
    }
  }
};
