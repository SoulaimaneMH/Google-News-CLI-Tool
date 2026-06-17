#!/usr/bin/env node

import readline from 'readline';
import { exec } from 'child_process';

const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  underline: '\x1b[4m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
  bgCyan: '\x1b[46m',
  bgBlue: '\x1b[44m',
};

let spinnerInterval;
function startSpinner(text) {
  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  let i = 0;
  process.stdout.write('\x1b[?25l'); // Hide cursor
  spinnerInterval = setInterval(() => {
    process.stdout.write(`\r\x1b[36m${frames[i++]}\x1b[0m ${text}`);
    i %= frames.length;
  }, 80);
}

function stopSpinner() {
  if (spinnerInterval) {
    clearInterval(spinnerInterval);
    process.stdout.write('\r\x1b[K'); // Clear line
    process.stdout.write('\x1b[?25h'); // Show cursor
  }
}

function decodeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .trim();
}

function parseRss(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];
    
    let title = (itemContent.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    let link = (itemContent.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
    let pubDate = (itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
    let source = (itemContent.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || '';
    
    title = decodeHtml(title);
    link = decodeHtml(link);
    pubDate = decodeHtml(pubDate);
    source = decodeHtml(source);

    // Clean up Google News title format "Title - Source"
    if (!source && title.includes(' - ')) {
      const parts = title.split(' - ');
      source = parts.pop();
      title = parts.join(' - ');
    } else if (source && title.endsWith(` - ${source}`)) {
      title = title.substring(0, title.length - (source.length + 3));
    }

    items.push({ title, link, pubDate, source });
  }
  return items;
}

async function fetchNews({ search, topic, country = 'US', lang = 'en' }) {
  let url;
  const hl = `${lang}-${country.toUpperCase()}`;
  const gl = country.toUpperCase();
  const ceid = `${gl}:${lang}`;

  if (search) {
    url = `https://news.google.com/rss/search?q=${encodeURIComponent(search)}&hl=${hl}&gl=${gl}&ceid=${ceid}`;
  } else if (topic) {
    const topicUpper = topic.toUpperCase();
    url = `https://news.google.com/rss/headlines/section/topic/${topicUpper}?hl=${hl}&gl=${gl}&ceid=${ceid}`;
  } else {
    url = `https://news.google.com/rss?hl=${hl}&gl=${gl}&ceid=${ceid}`;
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const xml = await response.text();
  return parseRss(xml);
}

function getRelativeTime(dateStr) {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else {
      return `${diffDays}d ago (${date.toLocaleDateString()})`;
    }
  } catch (e) {
    return dateStr;
  }
}

function displayArticles(articles, limit) {
  const list = articles.slice(0, limit);
  if (list.length === 0) {
    console.log(`\n${colors.yellow}No news articles found.${colors.reset}\n`);
    return;
  }

  console.log(`\n${colors.bold}${colors.bgCyan}${colors.white} GOOGLE NEWS HEADLINES ${colors.reset}\n`);
  
  list.forEach((art, index) => {
    const num = `${index + 1}`.padStart(2, ' ');
    const relativeTime = getRelativeTime(art.pubDate);
    
    console.log(`${colors.cyan}${num}.${colors.reset} ${colors.bold}${art.title}${colors.reset}`);
    console.log(`    ${colors.green}Source:${colors.reset} ${art.source}  ${colors.gray}|  Published:${colors.reset} ${relativeTime}`);
    console.log(`    ${colors.dim}${colors.underline}${art.link}${colors.reset}`);
    console.log('');
  });
}

function openUrl(url) {
  const startCmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start ""' : 'xdg-open';
  exec(`${startCmd} "${url.replace(/"/g, '\\"')}"`, (err) => {
    if (err) {
      console.error(`${colors.red}Failed to open browser: ${err.message}${colors.reset}`);
    }
  });
}

function askQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise((resolve) => rl.question(query, (ans) => {
    rl.close();
    resolve(ans.trim());
  }));
}

async function startInteractiveLoop(articles, options) {
  let currentArticles = articles;
  let currentLimit = options.limit;

  while (true) {
    displayArticles(currentArticles, currentLimit);
    
    console.log(`${colors.bold}Menu Options:${colors.reset}`);
    console.log(`  [1-${Math.min(currentArticles.length, currentLimit)}] Enter number to open article in browser`);
    console.log(`  [s] Search for articles`);
    console.log(`  [t] Choose a topic`);
    console.log(`  [r] Refresh current feed`);
    console.log(`  [q] Quit`);
    
    const choice = await askQuestion(`\nChoose an option: `);
    const num = parseInt(choice, 10);
    
    if (!isNaN(num) && num >= 1 && num <= Math.min(currentArticles.length, currentLimit)) {
      const article = currentArticles[num - 1];
      console.log(`\nOpening: ${colors.bold}${article.title}${colors.reset} ...`);
      openUrl(article.link);
      console.log(`Opened in default web browser.\n`);
      await askQuestion('Press Enter to continue...');
    } else if (choice.toLowerCase() === 'q') {
      console.log(`\n${colors.cyan}Thank you for using Google News CLI. Goodbye!${colors.reset}\n`);
      process.exit(0);
    } else if (choice.toLowerCase() === 's') {
      const searchQuery = await askQuestion('\nEnter search query: ');
      if (searchQuery) {
        startSpinner(`Searching for "${searchQuery}"...`);
        try {
          currentArticles = await fetchNews({ search: searchQuery, country: options.country, lang: options.lang });
          stopSpinner();
        } catch (err) {
          stopSpinner();
          console.error(`\n${colors.red}Error fetching news: ${err.message}${colors.reset}\n`);
          await askQuestion('Press Enter to continue...');
        }
      }
    } else if (choice.toLowerCase() === 't') {
      console.log(`\n${colors.bold}Select a Topic:${colors.reset}`);
      const topics = ['WORLD', 'BUSINESS', 'TECHNOLOGY', 'ENTERTAINMENT', 'SPORTS', 'SCIENCE', 'HEALTH'];
      topics.forEach((t, i) => console.log(`  [${i + 1}] ${t}`));
      
      const topicChoice = await askQuestion('\nChoose topic number (or press Enter to cancel): ');
      const topicNum = parseInt(topicChoice, 10);
      if (!isNaN(topicNum) && topicNum >= 1 && topicNum <= topics.length) {
        const selectedTopic = topics[topicNum - 1];
        startSpinner(`Fetching news for topic "${selectedTopic}"...`);
        try {
          currentArticles = await fetchNews({ topic: selectedTopic, country: options.country, lang: options.lang });
          stopSpinner();
        } catch (err) {
          stopSpinner();
          console.error(`\n${colors.red}Error fetching news: ${err.message}${colors.reset}\n`);
          await askQuestion('Press Enter to continue...');
        }
      }
    } else if (choice.toLowerCase() === 'r') {
      startSpinner('Refreshing news feed...');
      try {
        currentArticles = await fetchNews({ country: options.country, lang: options.lang });
        stopSpinner();
      } catch (err) {
        stopSpinner();
        console.error(`\n${colors.red}Error refreshing news: ${err.message}${colors.reset}\n`);
        await askQuestion('Press Enter to continue...');
      }
    } else {
      console.log(`\n${colors.red}Invalid option. Please try again.${colors.reset}\n`);
      await askQuestion('Press Enter to continue...');
    }
  }
}

function parseArgs(args) {
  const options = {
    search: null,
    topic: null,
    limit: 10,
    country: 'US',
    lang: 'en',
    interactive: false,
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-s' || arg === '--search') {
      options.search = args[++i];
    } else if (arg === '-t' || arg === '--topic') {
      options.topic = args[++i];
    } else if (arg === '-l' || arg === '--limit') {
      options.limit = parseInt(args[++i], 10) || 10;
    } else if (arg === '-g' || arg === '--country') {
      options.country = args[++i];
    } else if (arg === '-hl' || arg === '--lang') {
      options.lang = args[++i];
    } else if (arg === '-i' || arg === '--interactive') {
      options.interactive = true;
    } else if (arg === '-h' || arg === '--help') {
      options.help = true;
    }
  }
  return options;
}

function printHelp() {
  console.log(`
${colors.bold}${colors.cyan}Google News CLI - Fetch the latest news from your terminal${colors.reset}

${colors.bold}Usage:${colors.reset}
  node index.js [options]

${colors.bold}Options:${colors.reset}
  -s, --search <query>   Search for articles matching the keywords
  -t, --topic <topic>     Filter by topic (WORLD, BUSINESS, TECHNOLOGY, ENTERTAINMENT, SPORTS, SCIENCE, HEALTH)
  -l, --limit <number>    Number of articles to display (default: 10)
  -g, --country <country> Country code (default: US)
  -hl, --lang <language>  Language code (default: en)
  -i, --interactive       Run in interactive browser mode
  -h, --help              Show this help message

${colors.bold}Examples:${colors.reset}
  node index.js
  node index.js -s "climate change"
  node index.js -t technology -l 5
  node index.js -i
`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  const spinnerMsg = options.search 
    ? `Searching for "${options.search}"...` 
    : options.topic 
      ? `Fetching topic "${options.topic}"...` 
      : 'Fetching latest headlines...';

  startSpinner(spinnerMsg);

  try {
    const articles = await fetchNews({
      search: options.search,
      topic: options.topic,
      country: options.country,
      lang: options.lang
    });
    
    stopSpinner();

    if (options.interactive) {
      await startInteractiveLoop(articles, options);
    } else {
      displayArticles(articles, options.limit);
    }
  } catch (err) {
    stopSpinner();
    console.error(`\n${colors.red}Error fetching news: ${err.message}${colors.reset}\n`);
    process.exit(1);
  }
}

main();
