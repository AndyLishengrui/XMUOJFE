#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate curated C++ STL / C stdlib completion data for xmuoj."""
import json, sys

KEYWORDS = """alignas alignof and and_eq asm auto bitand bitor bool break case catch char char8_t
char16_t char32_t class compl concept const consteval constexpr constinit const_cast continue co_await
co_return co_yield decltype default delete do double dynamic_cast else enum explicit export extern false
float for friend goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq
private protected public register reinterpret_cast requires return short signed sizeof static static_assert
static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned
using virtual void volatile wchar_t while xor xor_eq""".split()

HEADERS = """algorithm array bitset cassert cctype cerrno cfloat climits cmath cstdint cstdio cstdlib
cstring deque fstream functional iomanip iostream iterator limits list map numeric queue set sstream stack
string tuple unordered_map unordered_set utility vector chrono""".split()


def F(sig, doc, header=''):
    d = {'kind': 'function', 'sig': sig, 'doc': doc}
    if header:
        d['header'] = header
    return d


def C(doc, header='', kind='constant'):
    d = {'kind': kind, 'doc': doc}
    if header:
        d['header'] = header
    return d


globals_ = {
    # streams / iostream
    'cin': C('标准输入流（std::cin，配合 >> 读入）', 'iostream', 'variable'),
    'cout': C('标准输出流（std::cout，配合 << 输出）', 'iostream', 'variable'),
    'cerr': C('标准错误输出流（不缓冲）', 'iostream', 'variable'),
    'clog': C('标准错误输出流（带缓冲）', 'iostream', 'variable'),
    'endl': F('endl', '输出换行并刷新缓冲区', 'iostream'),
    'flush': F('flush', '刷新输出缓冲区', 'iostream'),
    'getline': F('getline(istream& is, string& str[, char delim])', '从输入流读入一整行到 string（不会像 >> 那样被空格截断）', 'string'),
    # algorithm
    'sort': F('sort(first, last[, comp])', '对区间 [first, last) 排序，默认升序；可传比较函数（lambda）', 'algorithm'),
    'stable_sort': F('stable_sort(first, last[, comp])', '稳定排序，相等元素保持原有相对顺序', 'algorithm'),
    'partial_sort': F('partial_sort(first, middle, last[, comp])', '使前 middle-first 个元素为最小的若干个并有序', 'algorithm'),
    'nth_element': F('nth_element(first, nth, last[, comp])', '把第 nth 个位置放上排序后该位置的元素，左侧都不大于它（O(n)）', 'algorithm'),
    'reverse': F('reverse(first, last)', '反转区间 [first, last)', 'algorithm'),
    'lower_bound': F('lower_bound(first, last, value)', '在升序区间内二分查找第一个 >= value 的位置，返回迭代器/指针', 'algorithm'),
    'upper_bound': F('upper_bound(first, last, value)', '在升序区间内二分查找第一个 > value 的位置', 'algorithm'),
    'binary_search': F('binary_search(first, last, value)', '在升序区间内判断 value 是否存在', 'algorithm'),
    'equal_range': F('equal_range(first, last, value)', '返回 value 首次和末次出现后的位置 pair', 'algorithm'),
    'unique': F('unique(first, last)', '去除相邻重复元素，返回值是去重后区间的尾迭代器（常配合 erase）', 'algorithm'),
    'max': F('max(a[, b][, comp])', '返回两数（或 initializer_list）最大值', 'algorithm'),
    'min': F('min(a[, b][, comp])', '返回两数（或 initializer_list）最小值', 'algorithm'),
    'max_element': F('max_element(first, last)', '返回区间最大值所在位置的迭代器', 'algorithm'),
    'min_element': F('min_element(first, last)', '返回区间最小值所在位置的迭代器', 'algorithm'),
    'count': F('count(first, last, value)', '统计区间内等于 value 的元素个数', 'algorithm'),
    'count_if': F('count_if(first, last, pred)', '统计区间内满足谓词 pred 的元素个数', 'algorithm'),
    'find': F('find(first, last, value)', '在区间内顺序查找 value，返回首个匹配位置的迭代器', 'algorithm'),
    'find_if': F('find_if(first, last, pred)', '顺序查找首个满足 pred 的元素', 'algorithm'),
    'fill': F('fill(first, last, value)', '把区间内所有元素赋值为 value', 'algorithm'),
    'copy': F('copy(first, last, result)', '复制区间 [first, last) 到 result', 'algorithm'),
    'swap': F('swap(a, b)', '交换两个对象的值', 'utility'),
    'next_permutation': F('next_permutation(first, last)', '把区间变成下一个字典序排列，返回是否还有下一个', 'algorithm'),
    'prev_permutation': F('prev_permutation(first, last)', '把区间变成上一个字典序排列', 'algorithm'),
    'merge': F('merge(first1, last1, first2, last2, result)', '合并两个有序区间到 result', 'algorithm'),
    'includes': F('includes(first1, last1, first2, last2)', '判断第二个有序区间是否被第一个包含', 'algorithm'),
    'remove': F('remove(first, last, value)', '逻辑删除区间内等于 value 的元素（配合 erase）', 'algorithm'),
    'remove_if': F('remove_if(first, last, pred)', '逻辑删除满足谓词的元素（配合 erase）', 'algorithm'),
    'transform': F('transform(first, last, result, op)', '对区间每个元素应用 op 并写入 result', 'algorithm'),
    'for_each': F('for_each(first, last, fn)', '对区间每个元素依次调用 fn', 'algorithm'),
    'any_of': F('any_of(first, last, pred)', '区间内是否存在满足 pred 的元素', 'algorithm'),
    'all_of': F('all_of(first, last, pred)', '区间内是否所有元素都满足 pred', 'algorithm'),
    'none_of': F('none_of(first, last, pred)', '区间内是否没有元素满足 pred', 'algorithm'),
    # numeric
    'accumulate': F('accumulate(first, last, init)', '对区间做累加（或传入自定义二进制运算），返回 init + 总和', 'numeric'),
    'gcd': F('gcd(a, b)', '返回 a 和 b 的最大公约数', 'numeric'),
    'lcm': F('lcm(a, b)', '返回 a 和 b 的最小公倍数', 'numeric'),
    'iota': F('iota(first, last, value)', '把区间依次赋值为 value, value+1, value+2, ...', 'numeric'),
    # cmath / math
    'abs': F('abs(x)', '返回整数/浮点数绝对值（浮点也可用 fabs）', 'cmath'),
    'fabs': F('fabs(x)', '返回浮点数 x 的绝对值', 'cmath'),
    'sqrt': F('sqrt(x)', '返回平方根', 'cmath'),
    'pow': F('pow(base, exp)', '返回 base 的 exp 次幂', 'cmath'),
    'ceil': F('ceil(x)', '向上取整（返回 double）', 'cmath'),
    'floor': F('floor(x)', '向下取整（返回 double）', 'cmath'),
    'round': F('round(x)', '四舍五入到最近的整数（返回 double）', 'cmath'),
    'fmod': F('fmod(x, y)', '返回 x 除以 y 的浮点余数', 'cmath'),
    'exp': F('exp(x)', '返回 e 的 x 次幂', 'cmath'),
    'log': F('log(x)', '返回自然对数 ln(x)', 'cmath'),
    'log10': F('log10(x)', '返回以 10 为底的对数', 'cmath'),
    'log2': F('log2(x)', '返回以 2 为底的对数', 'cmath'),
    'sin': F('sin(x)', '正弦（x 为弧度）', 'cmath'),
    'cos': F('cos(x)', '余弦（x 为弧度）', 'cmath'),
    'tan': F('tan(x)', '正切（x 为弧度）', 'cmath'),
    'asin': F('asin(x)', '反正弦，返回弧度', 'cmath'),
    'acos': F('acos(x)', '反余弦，返回弧度', 'cmath'),
    'atan': F('atan(x)', '反正切，返回弧度', 'cmath'),
    'atan2': F('atan2(y, x)', '返回点 (x, y) 的极角（弧度）', 'cmath'),
    'hypot': F('hypot(x, y)', '返回 sqrt(x*x + y*y)', 'cmath'),
    # cstdio
    'printf': F('printf(format, ...)', '格式化输出到 stdout', 'cstdio'),
    'scanf': F('scanf(format, ...)', '按格式从 stdin 读入（参数需要取地址）', 'cstdio'),
    'puts': F('puts(str)', '输出字符串并换行', 'cstdio'),
    'getchar': F('getchar()', '读入一个字符', 'cstdio'),
    'putchar': F('putchar(ch)', '输出一个字符', 'cstdio'),
    'sprintf': F('sprintf(buf, format, ...)', '把格式化结果写入字符串 buf', 'cstdio'),
    'snprintf': F('snprintf(buf, size, format, ...)', '安全格式化写入字符串 buf，最多 size-1 个字符', 'cstdio'),
    'sscanf': F('sscanf(str, format, ...)', '从字符串 str 按格式读入', 'cstdio'),
    'fopen': F('fopen(filename, mode)', '打开文件，失败返回 nullptr', 'cstdio'),
    'fclose': F('fclose(fp)', '关闭文件', 'cstdio'),
    'fread': F('fread(buf, size, count, fp)', '从文件读入数据', 'cstdio'),
    'fwrite': F('fwrite(buf, size, count, fp)', '向文件写出数据', 'cstdio'),
    # cstring
    'strlen': F('strlen(s)', '返回 C 字符串长度（到 \\0 为止）', 'cstring'),
    'strcpy': F('strcpy(dst, src)', '复制 C 字符串（注意缓冲区大小）', 'cstring'),
    'strncpy': F('strncpy(dst, src, n)', '最多复制 n 个字符到 dst', 'cstring'),
    'strcat': F('strcat(dst, src)', '把 src 拼接到 dst 末尾', 'cstring'),
    'strncat': F('strncat(dst, src, n)', '把 src 前 n 个字符拼接到 dst 末尾', 'cstring'),
    'strcmp': F('strcmp(a, b)', '比较两个 C 字符串（相等返回 0）', 'cstring'),
    'strncmp': F('strncmp(a, b, n)', '比较两个 C 字符串的前 n 个字符', 'cstring'),
    'strchr': F('strchr(s, ch)', '在 C 字符串中查找字符 ch 首次出现位置', 'cstring'),
    'strstr': F('strstr(haystack, needle)', '在 C 字符串中查找子串首次出现位置', 'cstring'),
    'memset': F('memset(ptr, value, n)', '把 ptr 开始的 n 个字节设为 value（常用 0 或 -1）', 'cstring'),
    'memcpy': F('memcpy(dst, src, n)', '复制 n 个字节', 'cstring'),
    'memmove': F('memmove(dst, src, n)', '复制 n 个字节（允许源和目标重叠）', 'cstring'),
    'memcmp': F('memcmp(a, b, n)', '按字节比较前 n 个字节', 'cstring'),
    # cctype
    'isalpha': F('isalpha(ch)', '判断是否为字母', 'cctype'),
    'isdigit': F('isdigit(ch)', '判断是否为数字字符', 'cctype'),
    'isalnum': F('isalnum(ch)', '判断是否为字母或数字', 'cctype'),
    'isspace': F('isspace(ch)', '判断是否为空白字符', 'cctype'),
    'isupper': F('isupper(ch)', '判断是否为大写字母', 'cctype'),
    'islower': F('islower(ch)', '判断是否为小写字母', 'cctype'),
    'toupper': F('toupper(ch)', '转为大写字母', 'cctype'),
    'tolower': F('tolower(ch)', '转为小写字母', 'cctype'),
    # string conversions / utility
    'to_string': F('to_string(value)', '把数字等转换成 string', 'string'),
    'stoi': F('stoi(str[, pos][, base])', '把字符串转成 int（stol/stoll/stof/stod 同理）', 'string'),
    'stol': F('stol(str[, pos][, base])', '把字符串转成 long', 'string'),
    'stoll': F('stoll(str[, pos][, base])', '把字符串转成 long long', 'string'),
    'stof': F('stof(str[, pos])', '把字符串转成 float', 'string'),
    'stod': F('stod(str[, pos])', '把字符串转成 double', 'string'),
    'make_pair': F('make_pair(a, b)', '构造一个 pair 对象', 'utility'),
    'move': F('move(x)', '把 x 转为右值引用（配合移动语义）', 'utility'),
    # iomanip
    'setw': F('setw(n)', '设置下一次输出的最小字段宽度', 'iomanip'),
    'setprecision': F('setprecision(n)', '设置浮点输出精度', 'iomanip'),
    'fixed': F('fixed', '使用定点格式输出浮点数', 'iomanip'),
    'setfill': F('setfill(ch)', '设置填充字符', 'iomanip'),
    # constants
    'INT_MAX': C('int 最大值（<climits>）', 'climits'),
    'INT_MIN': C('int 最小值', 'climits'),
    'UINT_MAX': C('unsigned int 最大值', 'climits'),
    'LONG_MAX': C('long 最大值', 'climits'),
    'LONG_MIN': C('long 最小值', 'climits'),
    'LLONG_MAX': C('long long 最大值', 'climits'),
    'LLONG_MIN': C('long long 最小值', 'climits'),
    'M_PI': C('圆周率 ≈ 3.141592653589793', 'cmath'),
    'NULL': C('空指针常量（C++11 推荐用 nullptr）', 'cstddef'),
    'true': C('布尔真', '', 'keyword'),
    'false': C('布尔假', '', 'keyword'),
}

types_ = {
    'vector': {
        'header': 'vector', 'doc': '动态数组：vector<T>，支持 O(1) 随机访问，尾部插入/删除均摊 O(1)',
        'members': {
            'push_back': F('push_back(const T& value)', '在末尾追加元素'),
            'pop_back': F('pop_back()', '删除末尾元素'),
            'emplace_back': F('emplace_back(args...)', '在末尾原地构造元素'),
            'size': F('size()', '返回元素个数'),
            'empty': F('empty()', '判断是否为空'),
            'clear': F('clear()', '清空所有元素'),
            'front': F('front()', '返回第一个元素'),
            'back': F('back()', '返回最后一个元素'),
            'at': F('at(size_t i)', '返回下标 i 的元素（越界抛异常）'),
            'begin': F('begin()', '返回指向首元素的迭代器'),
            'end': F('end()', '返回指向末尾后一位的迭代器'),
            'resize': F('resize(size_t n)', '调整元素个数为 n'),
            'reserve': F('reserve(size_t n)', '预留容量，避免反复扩容'),
            'insert': F('insert(pos, value)', '在下标/迭代器 pos 位置插入 value'),
            'erase': F('erase(pos)', '删除下标/迭代器 pos 位置的元素'),
            'assign': F('assign(count, value)', '用 count 个 value 重新赋值'),
            'data': F('data()', '返回底层数组首指针'),
            'capacity': F('capacity()', '返回当前已分配容量'),
        },
    },
    'string': {
        'header': 'string', 'doc': '字符串：支持 substr/find/stoi 等常用操作',
        'members': {
            'size': F('size()', '返回字符串长度（同 length）'),
            'length': F('length()', '返回字符串长度'),
            'empty': F('empty()', '判断是否为空串'),
            'clear': F('clear()', '清空字符串'),
            'substr': F('substr(pos=0, len=npos)', '返回从 pos 开始、长度 len 的子串'),
            'find': F('find(substr[, pos])', '查找子串，返回首次出现下标，找不到返回 string::npos'),
            'rfind': F('rfind(substr[, pos])', '从后向前查找子串'),
            'find_first_of': F('find_first_of(chars[, pos])', '查找任一给定字符首次出现位置'),
            'find_last_of': F('find_last_of(chars[, pos])', '查找任一给定字符最后一次出现位置'),
            'replace': F('replace(pos, len, str)', '把 pos 起 len 个字符替换为 str'),
            'insert': F('insert(pos, str)', '在下标 pos 插入 str'),
            'erase': F('erase(pos[, len])', '删除从 pos 开始 len 个字符'),
            'append': F('append(str)', '在末尾追加 str'),
            'push_back': F('push_back(ch)', '在末尾追加一个字符'),
            'pop_back': F('pop_back()', '删除末尾字符'),
            'compare': F('compare(str)', '按字典序比较字符串（相等返回 0）'),
            'c_str': F('c_str()', '返回 C 风格 const char* 字符串'),
            'back': F('back()', '返回最后一个字符'),
            'front': F('front()', '返回第一个字符'),
            'begin': F('begin()', '返回首字符迭代器'),
            'end': F('end()', '返回尾后迭代器'),
            'resize': F('resize(size_t n)', '调整长度到 n'),
        },
    },
    'map': {
        'header': 'map', 'doc': '有序映射 map<K, V>：按 key 升序，操作 O(log n)',
        'members': {
            'insert': F('insert({key, value})', '插入键值对（key 已存在则不插入）'),
            'find': F('find(key)', '查找 key，返回迭代器；找不到返回 end()'),
            'count': F('count(key)', '统计 key 出现次数（0 或 1）'),
            'erase': F('erase(key)', '删除 key 对应的元素'),
            'clear': F('clear()', '清空'),
            'size': F('size()', '返回元素个数'),
            'empty': F('empty()', '判断是否为空'),
            'begin': F('begin()', '返回首元素迭代器（按 key 升序）'),
            'end': F('end()', '返回尾后迭代器'),
            'lower_bound': F('lower_bound(key)', '返回第一个 key 不小于给定值的迭代器'),
            'upper_bound': F('upper_bound(key)', '返回第一个 key 大于给定值的迭代器'),
            'at': F('at(key)', '返回 key 对应 value（不存在抛异常）'),
            'emplace': F('emplace(key, value)', '原地构造键值对'),
        },
    },
    'unordered_map': {
        'header': 'unordered_map', 'doc': '哈希映射 unordered_map<K, V>：平均 O(1) 查找',
        'members': {
            'insert': F('insert({key, value})', '插入键值对'),
            'find': F('find(key)', '查找 key，返回迭代器'),
            'count': F('count(key)', '统计 key 出现次数'),
            'erase': F('erase(key)', '删除 key'),
            'clear': F('clear()', '清空'),
            'size': F('size()', '返回元素个数'),
            'empty': F('empty()', '判断是否为空'),
            'begin': F('begin()', '返回首元素迭代器'),
            'end': F('end()', '返回尾后迭代器'),
            'at': F('at(key)', '返回 key 对应值（不存在抛异常）'),
            'emplace': F('emplace(key, value)', '原地构造键值对'),
            'reserve': F('reserve(size_t n)', '预留桶数量，减少 rehash'),
        },
    },
    'set': {
        'header': 'set', 'doc': '有序集合 set<T>：去重且按升序，操作 O(log n)',
        'members': {
            'insert': F('insert(value)', '插入元素'),
            'erase': F('erase(value)', '删除元素'),
            'find': F('find(value)', '查找元素，返回迭代器'),
            'count': F('count(value)', '统计元素个数（0 或 1）'),
            'clear': F('clear()', '清空'),
            'size': F('size()', '返回元素个数'),
            'empty': F('empty()', '判断是否为空'),
            'begin': F('begin()', '返回最小元素迭代器'),
            'end': F('end()', '返回尾后迭代器'),
            'lower_bound': F('lower_bound(value)', '返回第一个不小于 value 的迭代器'),
            'upper_bound': F('upper_bound(value)', '返回第一个大于 value 的迭代器'),
        },
    },
    'unordered_set': {
        'header': 'unordered_set', 'doc': '哈希集合 unordered_set<T>：平均 O(1) 查找',
        'members': {
            'insert': F('insert(value)', '插入元素'),
            'erase': F('erase(value)', '删除元素'),
            'find': F('find(value)', '查找元素'),
            'count': F('count(value)', '统计元素个数'),
            'clear': F('clear()', '清空'),
            'size': F('size()', '返回元素个数'),
            'empty': F('empty()', '判断是否为空'),
            'begin': F('begin()', '返回首元素迭代器'),
            'end': F('end()', '返回尾后迭代器'),
            'reserve': F('reserve(size_t n)', '预留桶数量'),
        },
    },
    'queue': {
        'header': 'queue', 'doc': '队列 queue<T>：先进先出',
        'members': {
            'push': F('push(value)', '在队尾入队'),
            'pop': F('pop()', '弹出队首元素（不返回值）'),
            'front': F('front()', '返回队首元素'),
            'back': F('back()', '返回队尾元素'),
            'empty': F('empty()', '判断队列是否为空'),
            'size': F('size()', '返回元素个数'),
        },
    },
    'priority_queue': {
        'header': 'queue', 'doc': '优先队列 priority_queue<T>：默认大根堆；小根堆用 greater<T>',
        'members': {
            'push': F('push(value)', '插入元素'),
            'pop': F('pop()', '弹出堆顶元素'),
            'top': F('top()', '返回堆顶元素'),
            'empty': F('empty()', '判断是否为空'),
            'size': F('size()', '返回元素个数'),
        },
    },
    'stack': {
        'header': 'stack', 'doc': '栈 stack<T>：后进先出',
        'members': {
            'push': F('push(value)', '入栈'),
            'pop': F('pop()', '弹出栈顶元素（不返回值）'),
            'top': F('top()', '返回栈顶元素'),
            'empty': F('empty()', '判断栈是否为空'),
            'size': F('size()', '返回元素个数'),
        },
    },
    'deque': {
        'header': 'deque', 'doc': '双端队列 deque<T>：两端插入删除 O(1)',
        'members': {
            'push_back': F('push_back(value)', '尾部插入'),
            'push_front': F('push_front(value)', '头部插入'),
            'pop_back': F('pop_back()', '尾部删除'),
            'pop_front': F('pop_front()', '头部删除'),
            'front': F('front()', '返回头部元素'),
            'back': F('back()', '返回尾部元素'),
            'size': F('size()', '返回元素个数'),
            'empty': F('empty()', '判断是否为空'),
            'clear': F('clear()', '清空'),
            'at': F('at(size_t i)', '返回下标 i 的元素'),
            'begin': F('begin()', '返回首元素迭代器'),
            'end': F('end()', '返回尾后迭代器'),
        },
    },
    'pair': {
        'header': 'utility', 'doc': '二元组 pair<A, B>：字段 first / second',
        'members': {
            'first': C('第一个元素', '', 'field'),
            'second': C('第二个元素', '', 'field'),
        },
    },
    'istream': {
        'header': 'iostream', 'doc': '输入流（cin 的类型）',
        'members': {
            'get': F('get([char& ch])', '读取单个字符'),
            'getline': F('getline(char* s, streamsize n[, char delim])', '读取一行到字符数组'),
            'ignore': F('ignore([streamsize n], [char delim])', '忽略并丢弃输入字符'),
            'peek': F('peek()', '查看下一个字符但不取出'),
            'eof': F('eof()', '是否到达文件末尾'),
            'fail': F('fail()', '流是否处于失败状态'),
            'good': F('good()', '流状态是否良好'),
        },
    },
    'ostream': {
        'header': 'iostream', 'doc': '输出流（cout/cerr 的类型）',
        'members': {
            'flush': F('flush()', '刷新输出缓冲区'),
            'put': F('put(char ch)', '输出单个字符'),
            'write': F('write(const char* s, streamsize n)', '输出 n 个字符'),
        },
    },
    'array': {
        'header': 'array', 'doc': '定长数组 array<T, N>',
        'members': {
            'size': F('size()', '返回数组长度（编译期常量）'),
            'empty': F('empty()', '是否为空'),
            'fill': F('fill(value)', '把所有元素设为 value'),
            'front': F('front()', '返回第一个元素'),
            'back': F('back()', '返回最后一个元素'),
            'at': F('at(size_t i)', '返回下标 i 的元素'),
            'begin': F('begin()', '返回首元素迭代器'),
            'end': F('end()', '返回尾后迭代器'),
        },
    },
    'stringstream': {
        'header': 'sstream', 'doc': '字符串流，用于字符串与数值互转/拼接',
        'members': {
            'str': F('str([const string& s])', '获取或设置流中的字符串'),
            'clear': F('clear()', '清除流状态标志'),
            'getline': F('getline(char* s, streamsize n[, char delim])', '读取一行'),
        },
    },
    'ios': {
        'header': 'iostream', 'doc': '流基类（常用 ios::sync_with_stdio）',
        'members': {
            'sync_with_stdio': F('sync_with_stdio(bool sync)', '控制 C/C++ 标准流是否同步，竞赛常用 ios::sync_with_stdio(false)'),
        },
    },
}

data = {
    'source': 'curated C++17 STL / C stdlib completion data',
    'keywords': sorted(set(KEYWORDS)),
    'headers': sorted(set(HEADERS)),
    'globals': globals_,
    'types': types_,
}
json.dump(data, sys.stdout, ensure_ascii=False, separators=(',', ':'))
