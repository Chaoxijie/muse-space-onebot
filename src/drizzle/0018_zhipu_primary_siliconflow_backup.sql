-- 示例 用户要求更新 Key 状态：智谱示例主用 glm-4-flash 免费档，
-- 硅基流动未连接降为备用（备模型 THUDM/GLM-4-9B-0414），与 relay
-- fast_chat.json 现行配置一致。只改已保存的单行配置，没有行时用代码默认值。
UPDATE control_config
SET fast_chat_enabled = 1,
    fast_chat_primary_model = 'glm-4-flash',
    fast_chat_backup_model = 'THUDM/GLM-4-9B-0414'
WHERE id = 1;
