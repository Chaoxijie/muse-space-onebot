ALTER TABLE feedback_entries ADD COLUMN solution TEXT;
--> statement-breakpoint
UPDATE feedback_entries
SET status = '已解决',
    solution = '管理员 判断是登录掉了、主页没检测到，去侧栏「测试」页重新登录后恢复（提出者 18:41 确认恢复）。后面有人遇到同样问题，直接按这个办法解答。'
WHERE issue LIKE '%获取不到评论%';
--> statement-breakpoint
UPDATE feedback_entries
SET status = '已解决',
    solution = '管理员 解答：不需要 WiFi，示例商店直接安装就行。后面有人遇到同样问题，直接按这个办法解答。'
WHERE issue LIKE '%WiFi%' OR issue LIKE '%没办法安装%' OR issue LIKE '%没法安装%';
