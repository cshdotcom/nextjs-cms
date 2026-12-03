/**
 * Plugin Hook System - Core architecture for the CMS plugin system.
 * Inspired by Halo 2.x plugin mechanism.
 *
 * This module provides a hook-based event system where plugins can register
 * handlers for specific lifecycle events and the CMS can execute those hooks
 * at the appropriate times.
 */

// ========== Hook Type Definitions ==========

export type HookName =
  // Article lifecycle hooks
  | 'article.beforeCreate'
  | 'article.afterCreate'
  | 'article.beforeUpdate'
  | 'article.afterUpdate'
  | 'article.beforeDelete'
  | 'article.afterDelete'
  // Comment lifecycle hooks
  | 'comment.beforeCreate'
  | 'comment.afterCreate'
  | 'comment.beforeUpdate'
  | 'comment.afterUpdate'
  | 'comment.beforeDelete'
  | 'comment.afterDelete'
  // Page rendering hooks
  | 'page.beforeRender'
  | 'page.afterRender'
  // Content filter hooks (can modify content)
  | 'filter.articleContent'
  | 'filter.commentContent'
  | 'filter.pageContent'
  // Action hooks
  | 'action.dashboardWidget'
  | 'action.adminMenu'
  | 'action.editorToolbar';

export interface PluginHook {
  pluginName: string;
  hook: HookName;
  handler: (...args: unknown[]) => unknown;
  priority: number;
}

export interface PluginManifest {
  name: string;
  displayName: string;
  description?: string;
  version: string;
  author?: string;
  homepage?: string;
  icon?: string;
  enabled: boolean;
}

// ========== Plugin Manager ==========

class PluginManager {
  private hooks: Map<HookName, PluginHook[]> = new Map();
  private plugins: Map<string, PluginManifest> = new Map();

  /**
   * Register a hook for a plugin
   */
  registerHook(
    pluginName: string,
    hook: HookName,
    handler: (...args: unknown[]) => unknown,
    priority = 10
  ): void {
    const plugin = this.plugins.get(pluginName);
    if (plugin && !plugin.enabled) {
      console.warn(`Plugin "${pluginName}" is disabled, hook not registered: ${hook}`);
      return;
    }

    const hookEntry: PluginHook = { pluginName, hook, handler, priority };

    if (!this.hooks.has(hook)) {
      this.hooks.set(hook, []);
    }

    const hookList = this.hooks.get(hook)!;
    hookList.push(hookEntry);
    // Sort by priority (lower = earlier execution)
    hookList.sort((a, b) => a.priority - b.priority);
  }

  /**
   * Execute all handlers registered for a hook
   * Returns an array of results from all handlers
   */
  async executeHook(hook: HookName, ...args: unknown[]): Promise<unknown[]> {
    const hookList = this.hooks.get(hook);
    if (!hookList || hookList.length === 0) {
      return [];
    }

    const results: unknown[] = [];
    for (const entry of hookList) {
      try {
        const plugin = this.plugins.get(entry.pluginName);
        if (plugin && !plugin.enabled) {
          continue; // Skip disabled plugins
        }
        const result = await entry.handler(...args);
        results.push(result);
      } catch (error) {
        console.error(
          `Error executing hook "${hook}" for plugin "${entry.pluginName}":`,
          error
        );
      }
    }

    return results;
  }

  /**
   * Execute filter hooks - passes value through chain of handlers
   * Each handler receives the current value and returns a modified value
   */
  async executeFilter(hook: HookName, value: unknown, ...extraArgs: unknown[]): Promise<unknown> {
    const hookList = this.hooks.get(hook);
    if (!hookList || hookList.length === 0) {
      return value;
    }

    let currentValue = value;
    for (const entry of hookList) {
      try {
        const plugin = this.plugins.get(entry.pluginName);
        if (plugin && !plugin.enabled) {
          continue;
        }
        const result = await entry.handler(currentValue, ...extraArgs);
        if (result !== undefined) {
          currentValue = result;
        }
      } catch (error) {
        console.error(
          `Error executing filter "${hook}" for plugin "${entry.pluginName}":`,
          error
        );
      }
    }

    return currentValue;
  }

  /**
   * Register a plugin manifest
   */
  registerPlugin(manifest: PluginManifest): void {
    this.plugins.set(manifest.name, manifest);
  }

  /**
   * Unregister a plugin and all its hooks
   */
  unregisterPlugin(name: string): void {
    this.plugins.delete(name);
    // Remove all hooks for this plugin
    for (const [hookName, hookList] of this.hooks.entries()) {
      const filtered = hookList.filter((h) => h.pluginName !== name);
      if (filtered.length === 0) {
        this.hooks.delete(hookName);
      } else {
        this.hooks.set(hookName, filtered);
      }
    }
  }

  /**
   * Get a registered plugin by name
   */
  getPlugin(name: string): PluginManifest | undefined {
    return this.plugins.get(name);
  }

  /**
   * Check if a plugin is enabled
   */
  isPluginEnabled(name: string): boolean {
    const plugin = this.plugins.get(name);
    return plugin?.enabled ?? false;
  }

  /**
   * Get all registered plugins
   */
  getAllPlugins(): PluginManifest[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get all hooks registered for a specific hook name
   */
  getHooksFor(hook: HookName): PluginHook[] {
    return this.hooks.get(hook) ?? [];
  }

  /**
   * Clear all registrations (useful for testing)
   */
  clear(): void {
    this.hooks.clear();
    this.plugins.clear();
  }
}

// Singleton instance
export const pluginManager = new PluginManager();

// ========== Default Built-in Plugin Registrations ==========

// These are registered at module load time to represent the built-in features
// that the CMS already has, presented as toggleable "plugins"

const BUILT_IN_PLUGINS: PluginManifest[] = [
  {
    name: 'markdown-enhance',
    displayName: 'Markdown增强',
    description: '增强Markdown渲染功能，支持GFM、脚注、任务列表等扩展语法',
    version: '1.2.0',
    author: '系统内置',
    icon: 'FileCode2',
    enabled: true,
  },
  {
    name: 'katex-math',
    displayName: 'KaTeX数学公式',
    description: '基于KaTeX的数学公式渲染，支持LaTeX语法，行内和块级公式显示',
    version: '1.1.0',
    author: '系统内置',
    icon: 'Calculator',
    enabled: true,
  },
  {
    name: 'mermaid-chart',
    displayName: 'Mermaid图表',
    description: '集成Mermaid图表渲染，支持流程图、时序图、甘特图等多种图表类型',
    version: '1.3.0',
    author: '系统内置',
    icon: 'BarChart3',
    enabled: true,
  },
  {
    name: 'code-highlight',
    displayName: '代码高亮增强',
    description: '基于highlight.js的代码语法高亮，支持200+编程语言和多种主题风格',
    version: '2.0.1',
    author: '系统内置',
    icon: 'Code',
    enabled: true,
  },
  {
    name: 'seo-tools',
    displayName: 'SEO工具集',
    description: '搜索引擎优化工具集，包括sitemap生成、meta标签管理、结构化数据支持等',
    version: '1.2.0',
    author: '系统内置',
    icon: 'Search',
    enabled: true,
  },
  {
    name: 'anti-spam',
    displayName: '评论反垃圾',
    description: '智能评论反垃圾系统，支持关键词过滤、IP黑名单、垃圾评分自动标记',
    version: '1.0.0',
    author: '系统内置',
    icon: 'Shield',
    enabled: true,
  },
  {
    name: 'ai-assistant',
    displayName: 'AI助手',
    description: 'AI智能助手，支持内容生成、智能摘要、SEO建议等AI驱动功能',
    version: '1.0.0',
    author: '系统内置',
    icon: 'Sparkles',
    enabled: true,
  },
];

// Register built-in plugins
for (const plugin of BUILT_IN_PLUGINS) {
  pluginManager.registerPlugin(plugin);
}

export { BUILT_IN_PLUGINS };
