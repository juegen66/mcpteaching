#!/usr/bin/env python3
import asyncio
import json
import sys
from typing import Any, Dict
import httpx
from bs4 import BeautifulSoup
import requests
from urllib.parse import urljoin, urlparse
import time

async def main():
    """MCP服务器主函数"""
    
    async def handle_list_tools():
        """返回可用的工具列表"""
        tools = [
            {
                "name": "fetch_webpage",
                "description": "获取网页内容",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "url": {
                            "type": "string",
                            "description": "要获取的网页URL"
                        },
                        "timeout": {
                            "type": "number",
                            "description": "请求超时时间（秒）",
                            "default": 10
                        }
                    },
                    "required": ["url"]
                }
            },
            {
                "name": "extract_links",
                "description": "从网页中提取所有链接",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "url": {
                            "type": "string",
                            "description": "要分析的网页URL"
                        },
                        "base_url": {
                            "type": "string",
                            "description": "用于解析相对链接的基础URL（可选）"
                        }
                    },
                    "required": ["url"]
                }
            },
            {
                "name": "extract_text",
                "description": "从网页中提取纯文本内容",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "url": {
                            "type": "string",
                            "description": "要提取文本的网页URL"
                        },
                        "selector": {
                            "type": "string",
                            "description": "CSS选择器（可选），用于选择特定元素"
                        }
                    },
                    "required": ["url"]
                }
            },
            {
                "name": "crawl_sitemap",
                "description": "爬取网站地图",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "base_url": {
                            "type": "string",
                            "description": "网站基础URL"
                        },
                        "max_depth": {
                            "type": "number",
                            "description": "最大爬取深度",
                            "default": 2
                        },
                        "max_pages": {
                            "type": "number",
                            "description": "最大页面数量",
                            "default": 10
                        }
                    },
                    "required": ["base_url"]
                }
            }
        ]
        
        return {
            "jsonrpc": "2.0",
            "result": {"tools": tools}
        }

    async def handle_call_tool(params: Dict[str, Any]):
        """处理工具调用"""
        tool_name = params.get("name")
        arguments = params.get("arguments", {})
        
        try:
            if tool_name == "fetch_webpage":
                result = await fetch_webpage(arguments.get("url"), arguments.get("timeout", 10))
            elif tool_name == "extract_links":
                result = await extract_links(arguments.get("url"), arguments.get("base_url"))
            elif tool_name == "extract_text":
                result = await extract_text(arguments.get("url"), arguments.get("selector"))
            elif tool_name == "crawl_sitemap":
                result = await crawl_sitemap(
                    arguments.get("base_url"),
                    arguments.get("max_depth", 2),
                    arguments.get("max_pages", 10)
                )
            else:
                return {
                    "jsonrpc": "2.0",
                    "error": {"code": -32601, "message": f"Unknown tool: {tool_name}"}
                }
            
            return {
                "jsonrpc": "2.0",
                "result": {"content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False, indent=2)}]}
            }
        
        except Exception as e:
            return {
                "jsonrpc": "2.0",
                "error": {"code": -32603, "message": f"Tool execution failed: {str(e)}"}
            }

    async def fetch_webpage(url: str, timeout: int = 10) -> Dict[str, Any]:
        """获取网页内容"""
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()
            
            return {
                "url": url,
                "status_code": response.status_code,
                "headers": dict(response.headers),
                "content": response.text,
                "encoding": response.encoding
            }

    async def extract_links(url: str, base_url: str = None) -> Dict[str, Any]:
        """从网页中提取链接"""
        page_data = await fetch_webpage(url)
        soup = BeautifulSoup(page_data["content"], 'html.parser')
        
        links = []
        for link in soup.find_all('a', href=True):
            href = link['href']
            text = link.get_text(strip=True)
            
            # 解析绝对URL
            if base_url:
                full_url = urljoin(base_url, href)
            else:
                full_url = urljoin(url, href)
            
            links.append({
                "text": text,
                "href": href,
                "full_url": full_url
            })
        
        return {
            "url": url,
            "total_links": len(links),
            "links": links
        }

    async def extract_text(url: str, selector: str = None) -> Dict[str, Any]:
        """从网页中提取文本"""
        page_data = await fetch_webpage(url)
        soup = BeautifulSoup(page_data["content"], 'html.parser')
        
        if selector:
            elements = soup.select(selector)
            text = "\n".join([elem.get_text(strip=True) for elem in elements])
        else:
            # 移除脚本和样式元素
            for script in soup(["script", "style"]):
                script.decompose()
            text = soup.get_text(strip=True)
        
        return {
            "url": url,
            "selector": selector,
            "text": text,
            "word_count": len(text.split())
        }

    async def crawl_sitemap(base_url: str, max_depth: int = 2, max_pages: int = 10) -> Dict[str, Any]:
        """爬取网站地图"""
        visited = set()
        to_visit = [(base_url, 0)]
        sitemap = []
        
        while to_visit and len(sitemap) < max_pages:
            url, depth = to_visit.pop(0)
            
            if url in visited or depth > max_depth:
                continue
            
            visited.add(url)
            
            try:
                # 获取页面信息
                page_data = await fetch_webpage(url)
                soup = BeautifulSoup(page_data["content"], 'html.parser')
                
                title = soup.find('title')
                title_text = title.get_text(strip=True) if title else "No title"
                
                page_info = {
                    "url": url,
                    "title": title_text,
                    "depth": depth,
                    "status_code": page_data["status_code"]
                }
                sitemap.append(page_info)
                
                # 如果还未达到最大深度，添加子链接
                if depth < max_depth:
                    links_data = await extract_links(url, base_url)
                    for link in links_data["links"]:
                        full_url = link["full_url"]
                        # 只爬取同域名的链接
                        if urlparse(full_url).netloc == urlparse(base_url).netloc:
                            if full_url not in visited:
                                to_visit.append((full_url, depth + 1))
                
                # 添加延迟以避免过于频繁的请求
                await asyncio.sleep(0.5)
                
            except Exception as e:
                sitemap.append({
                    "url": url,
                    "title": f"Error: {str(e)}",
                    "depth": depth,
                    "status_code": None
                })
        
        return {
            "base_url": base_url,
            "total_pages": len(sitemap),
            "max_depth": max_depth,
            "sitemap": sitemap
        }

    # 主循环处理JSON-RPC请求
    while True:
        try:
            line = await asyncio.get_event_loop().run_in_executor(None, sys.stdin.readline)
            if not line:
                break
            
            try:
                request = json.loads(line.strip())
            except json.JSONDecodeError:
                continue
            
            method = request.get("method")
            params = request.get("params", {})
            request_id = request.get("id")
            
            if method == "initialize":
                response = {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {
                            "tools": {}
                        },
                        "serverInfo": {
                            "name": "crawler-server",
                            "version": "1.0.0"
                        }
                    }
                }
            elif method == "tools/list":
                tools_response = await handle_list_tools()
                response = {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "result": tools_response["result"]
                }
            elif method == "tools/call":
                call_response = await handle_call_tool(params)
                response = {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "result": call_response.get("result"),
                    "error": call_response.get("error")
                }
            elif method == "notifications/initialized":
                continue  # 忽略初始化通知
            else:
                response = {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "error": {"code": -32601, "message": f"Method not found: {method}"}
                }
            
            if "error" not in response or response["error"] is None:
                if "error" in response:
                    del response["error"]
            
            print(json.dumps(response), flush=True)
            
        except KeyboardInterrupt:
            break
        except Exception as e:
            error_response = {
                "jsonrpc": "2.0",
                "id": None,
                "error": {"code": -32603, "message": f"Internal error: {str(e)}"}
            }
            print(json.dumps(error_response), flush=True)

if __name__ == "__main__":
    asyncio.run(main()) 