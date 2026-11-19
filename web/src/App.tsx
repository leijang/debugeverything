import { Alert, Card, Flex, Typography } from 'antd';

/**
 * 管理台骨架页。功能页面在 M1 的 F009/F010 规格中按 feature 目录落地。
 */
export function App() {
  return (
    <Flex justify="center" align="center" style={{ minHeight: '100vh', padding: 24 }}>
      <Card style={{ maxWidth: 720, width: '100%' }}>
        <Typography.Title level={3}>DebugHelper 管理台</Typography.Title>
        <Typography.Paragraph type="secondary">
          项目初始化阶段：前端骨架已就绪，现场清单、工单与证据浏览在 M1 落地。
        </Typography.Paragraph>
        <Alert
          type="info"
          showIcon
          message="部署与接入文档"
          description="见仓库根目录 README.md 与 specs/开发路线图.md。"
        />
      </Card>
    </Flex>
  );
}
