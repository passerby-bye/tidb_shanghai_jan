# PawPal 项圈管理台 · 初版演示

主人可以查看一段散步中跑动、行走与停留的时长。管理台将本地计算的活动摘要交给 TiDB Link，由独立的用户 Agent 生成一段可回看的宠物日记。首页的地图与本地日记独立于管理台，不会自动切换为所选主人的数据。

## 运行与演示

使用 Node.js 24，在项目目录运行 npm start。使用打包好的 dist 时无需安装依赖。访问 http://127.0.0.1:8799/admin ，点击 PawPal 返回首页。修改前端源码时另运行 npm ci 和 npm run build。

1. 新增主人，输入演示主人、豆包、DEMO-01。每份档案对应一个宠物和唯一项圈编号。编辑可以停用或恢复。编号仅作登记，串口由操作员选择，未验证设备身份。
2. 选择合成回放。预期得到散步 1160 秒、停留 135 秒、跑动 180 秒。换到另一位主人确认记录独立，刷新后仍保留。
3. 有设备时使用桌面 Chrome 或 Edge，通过 USB 采集 10 秒。设备以 115200 波特率连续输出 README 中九列 CSV，每行换行，至少连续 3 秒，推荐 10 Hz。首尾不完整行舍弃。无 GPS 的单独 IMU 不能直接套用本分类器。也可以导入符合格式的 CSV，导入来源由操作员核实。
4. 配置后点击生成。核对日记及 Session ID，在 Link 控制台确认成功。失败时保留摘要，不用本地文字代替云端结果。每笔记录创建独立 Agent 和会话，可能消耗额度。超过 90 秒或连接中断，先查平台状态，再重试同一记录。
5. 现场验收应使用实体设备采集，保留输入、成功会话和页面结果。合成回放仅用于演练。参见[上海赛道](https://venturedhackathon.com/events/shanghai-2026)。

## 配置 TiDB Link

按[官方开发路径](https://github.com/mem9-ai/tidblink-dev-guide/blob/main/references/development-path.md)完成阶段 0 至 2。组织管理员确认模型、Sandbox 和 Drive9 可用，创建一个文字模板，不挂设备控制工具。建议模板要求只根据传入摘要用中文写作，保留数据来源，不做健康诊断。

管理员在可信服务端使用组织密钥调用 POST /api/v1/org/users，externalId 使用本项目独立前缀加本地主人编号，displayName 使用化名。保存 user.userId。再 POST /api/v1/org/users/{userId}/api-keys，传入 name，妥善保存一次性 token。管理台新增用户不会自动开通平台账号。使用对应用户密钥核实 GET /api/v1/user/agent-templates 及 GET /api/v1/agent-models。

项目根目录创建私有 .env，填写实际值，重启服务。编号 1 对应管理页的 #1，其他主人逐一配置，不能复用。若更换数据库必须重新核对编号映射。不要发送密钥、提交 .env 或把它放到 dist。

    TIDB_LINK_BASE_URL=https://实际服务域名
    TIDB_LINK_TEMPLATE_ID=模板ID
    TIDB_LINK_USER_KEY_1=对应用户密钥
    TIDB_LINK_MODEL=可选的可用模型ID

地址只填服务根地址。使用默认模型时直接省略最后一行。已配置仅代表变量存在。服务端用用户 Bearer 密钥依次 POST /api/v1/user/agents 和 /api/v1/user/sessions，先 GET /api/v1/user/sessions/{sessionId}/events?stream=true，再 POST 同路径 events 的 InputMessageEvent。请求标识随记录保存，重复操作复用。收到 turn_finished 且 succeeded 并有文本才保存日记。当前只向应用反馈，不反向控制设备。

## 数据与接口边界

- 已使用 activity.js 生成的 10 Hz 合成 GPS 和六轴信号，7 段。5 秒左右窗口的阈值推测未经过实测校准。
- 候选验证集为 Vehkaoja 等人发布的 [Movement Sensor Dataset for Dog Behavior Classification V4](https://doi.org/10.17632/vxhx934tbn.4)。100 Hz 项圈与胸背带加速度和角速度，七类任务。尚未下载或训练。计划单独评估项圈信号，按犬划分训练和测试，步行、快步与疾驰分别核对，不补造 GPS 或把嗅闻等同于静止。
- 本机 POST JSON 接口要求同源。/api/users 空对象列出用户，传 name、dog、collar 新增，附 id 和 enabled 更新。/api/import 接收 id、source、csv。/api/records 用 id 查最近 30 条。/api/diary 用 id 和 record 请求生成。id 指本地主人编号，record 指记录编号。
- 仅供可信单机操作员使用，没有登录和多租户权限控制。不要公网转发。SQLite 文件 pawpal.sqlite 含主人档案、摘要、日记和调用标识。原始 CSV 只在内存计算，Link 收到来源与运动摘要。停用不撤销平台密钥。公开部署前应加入身份认证、权限校验、密钥托管和数据删除机制。
- 当前验证覆盖本地浏览器与模拟 Link 应答，真实平台及 USB 设备仍需联调。
