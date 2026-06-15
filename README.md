# 乡音收集

一个用于收集和保存各地方言发音的网页应用。

## 功能特性

- **句子管理**：添加、删除方言句子，支持去重
- **录音功能**：每个句子一条录音，可录制、播放、清空
- **本地存储**：所有数据存储在浏览器本地
- **家乡位置**：设置家乡位置
- **数据导出**：导出/导入数据为 JSON 文件
- **统计信息**：查看录音数量、时长、文本量等统计

## 技术栈

- **前端框架**：Vite + TypeScript
- **UI 库**：dkh-ui
- **存储**：IndexedDB
- **录音**：MediaRecorder API

## 开发

```bash
# 安装依赖
pnpm install

# 启动开发服务器（端口 5173，开放局域网）
pnpm run dev

# 构建生产版本
pnpm run build
```

## 使用说明

1. **添加句子**
   - 点击顶部"添加"按钮展开添加面板
   - 手动输入句子或点击"加载默认"导入默认文本
   - 每行一个句子，系统自动去重

2. **录音**
   - 点击句子右侧"录音"按钮开始录音
   - 再次点击"停止"完成录音
   - 录音后可"播放"或"清空"

3. **设置**
   - 在"设置"标签页中，输入家乡名称并保存
   - 可导出/导入数据备份

4. **统计**
   - 在"统计"标签页中，查看录音数量、时长、文本量等信息

## 数据结构

```typescript
interface Sentence {
  id: string;
  text: string;
  source: 'default' | 'custom';
  createdAt: number;
}

interface Recording {
  id: string;
  sentenceId: string;
  audioBlob: Blob;
  duration: number; // 毫秒
  createdAt: number;
}

interface UserSettings {
  hometown: string | null;
  latitude?: number;
  longitude?: number;
  lastExportAt: number | null;
}
```

## 导出数据格式

```json
{
  "version": "1.0.0",
  "exportedAt": 1234567890,
  "sentences": [...],
  "recordings": [...],
  "settings": {...},
  "statistics": {
    "totalRecordings": 10,
    "totalDuration": 60000,
    "totalTextLength": 200
  }
}
```

## 注意事项

- 录音需要麦克风权限
- 数据存储在浏览器本地，清除浏览器数据会丢失录音
- 建议定期导出数据备份

## 许可证

Apache License 2.0