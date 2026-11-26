import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const users = sqliteTable('users',{
    id:integer('id').primaryKey({autoIncrement:true}),
    username:text('name').notNull(),
    email:text('email').notNull().unique(),
    password:text('password').notNull(),
})
export const tokenBlackList = sqliteTable("token_blacklist",{
    id:integer('id').primaryKey({autoIncrement:true}),
    tokenHash:text("token_hash").notNull().unique(),
    expiresAt:integer("expires_at",{mode:"timestamp"}).notNull(),
    createdAt:integer("created_at",{mode:"timestamp"}).$default(()=>new Date()),
})
