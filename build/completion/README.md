# 代码编辑器补全数据生成器

- `gen_python_completion.py`：用 Python 3.11 的 `inspect` 导出内置函数 / 常用标准库 / 基础类型方法
  → `src/utils/python_completion.json`（py-exam 前端 `src/utils/` 用的是同一份）。
  运行示例：
  ```bash
  sudo docker exec -i judge-server /opt/python3.11/bin/python3 - < build/completion/gen_python_completion.py \
    > src/utils/python_completion.json
  ```
- `gen_c_completion.py`：手工维护的 C11 标准库 API + 签名表
  → `src/utils/c_completion.json`：
  ```bash
  python3 build/completion/gen_c_completion.py > src/utils/c_completion.json
  ```
- `gen_cpp_completion.py`：手工维护的 C++ STL / C 标准库 API + 签名表
  → `src/utils/cpp_completion.json`：
  ```bash
  python3 build/completion/gen_cpp_completion.py > src/utils/cpp_completion.json
  ```
- 修改 JSON 后重建前端（OnlineJudgeFE 需 `npm run build:themes` 并走三主题部署；
  py-exam 同步 `python_completion.json` + `pythonIntellisense.js` 后 `npm run build` 部署）。
