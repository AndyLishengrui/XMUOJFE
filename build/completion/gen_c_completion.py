#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate curated C11 standard library completion data for xmuoj."""
import json, sys

KEYWORDS = """auto break case char const continue default do double else enum extern float for goto if
inline int long register restrict return short signed sizeof static struct switch typedef union unsigned
void volatile while _Alignas _Alignof _Atomic _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert
_Thread_local""".split()

HEADERS = """assert.h complex.h ctype.h errno.h fenv.h float.h inttypes.h iso646.h limits.h locale.h math.h
setjmp.h signal.h stdalign.h stdarg.h stdatomic.h stdbool.h stddef.h stdint.h stdio.h stdlib.h stdnoreturn.h
string.h tgmath.h threads.h time.h uchar.h wchar.h wctype.h""".split()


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


def T(doc, header=''):
    return C(doc, header, 'type')


globals_ = {
    # stdio.h
    'printf': F('printf(const char* format, ...)', '按格式输出到 stdout，返回输出字符数', 'stdio.h'),
    'fprintf': F('fprintf(FILE* stream, const char* format, ...)', '按格式输出到指定文件流', 'stdio.h'),
    'sprintf': F('sprintf(char* buf, const char* format, ...)', '把格式化结果写入字符串 buf', 'stdio.h'),
    'snprintf': F('snprintf(char* buf, size_t n, const char* format, ...)', '安全格式化写入 buf，最多 n-1 个字符', 'stdio.h'),
    'scanf': F('scanf(const char* format, ...)', '按格式从 stdin 读入（参数要取地址 &x）', 'stdio.h'),
    'fscanf': F('fscanf(FILE* stream, const char* format, ...)', '按格式从文件流读入', 'stdio.h'),
    'sscanf': F('sscanf(const char* str, const char* format, ...)', '从字符串按格式读入', 'stdio.h'),
    'getchar': F('getchar()', '从 stdin 读入一个字符（返回 int，EOF 为 -1）', 'stdio.h'),
    'putchar': F('putchar(int ch)', '向 stdout 输出一个字符', 'stdio.h'),
    'puts': F('puts(const char* s)', '输出字符串并换行', 'stdio.h'),
    'fputs': F('fputs(const char* s, FILE* stream)', '向文件流输出字符串（不自动换行）', 'stdio.h'),
    'fgets': F('fgets(char* s, int n, FILE* stream)', '从文件流最多读 n-1 个字符到 s（保留换行符）', 'stdio.h'),
    'fopen': F('fopen(const char* filename, const char* mode)', '打开文件，模式如 "r"/"w"/"a"；失败返回 NULL', 'stdio.h'),
    'fclose': F('fclose(FILE* stream)', '关闭文件流', 'stdio.h'),
    'fread': F('fread(void* ptr, size_t size, size_t count, FILE* stream)', '从文件流读取 count 个 size 字节的元素', 'stdio.h'),
    'fwrite': F('fwrite(const void* ptr, size_t size, size_t count, FILE* stream)', '向文件流写出数据', 'stdio.h'),
    'fseek': F('fseek(FILE* stream, long offset, int whence)', '移动文件读写位置（whence: SEEK_SET/SEEK_CUR/SEEK_END）', 'stdio.h'),
    'ftell': F('ftell(FILE* stream)', '返回当前文件读写位置', 'stdio.h'),
    'rewind': F('rewind(FILE* stream)', '把文件读写位置移回开头', 'stdio.h'),
    'feof': F('feof(FILE* stream)', '是否已到文件末尾', 'stdio.h'),
    'ferror': F('ferror(FILE* stream)', '文件流是否出错', 'stdio.h'),
    'fflush': F('fflush(FILE* stream)', '刷新文件流缓冲区', 'stdio.h'),
    'perror': F('perror(const char* s)', '输出 s 加错误信息到 stderr', 'stdio.h'),
    'remove': F('remove(const char* filename)', '删除文件', 'stdio.h'),
    'rename': F('rename(const char* oldname, const char* newname)', '重命名文件', 'stdio.h'),
    'EOF': C('文件结束标志（通常为 -1）', 'stdio.h'),
    'FILE': T('文件流类型（stdio.h）', 'stdio.h'),
    # stdlib.h
    'malloc': F('malloc(size_t size)', '分配 size 字节内存，失败返回 NULL；需 free', 'stdlib.h'),
    'calloc': F('calloc(size_t nmemb, size_t size)', '分配并清零 nmemb*size 字节，失败返回 NULL', 'stdlib.h'),
    'realloc': F('realloc(void* ptr, size_t size)', '调整已分配内存大小，返回新指针（失败返回 NULL）', 'stdlib.h'),
    'free': F('free(void* ptr)', '释放 malloc/calloc/realloc 分配的内存', 'stdlib.h'),
    'atoi': F('atoi(const char* str)', '把字符串转成 int', 'stdlib.h'),
    'atol': F('atol(const char* str)', '把字符串转成 long', 'stdlib.h'),
    'atoll': F('atoll(const char* str)', '把字符串转成 long long', 'stdlib.h'),
    'atof': F('atof(const char* str)', '把字符串转成 double', 'stdlib.h'),
    'strtol': F('strtol(const char* str, char** endptr, int base)', '把字符串按 base 进制转成 long', 'stdlib.h'),
    'strtoll': F('strtoll(const char* str, char** endptr, int base)', '把字符串按 base 进制转成 long long', 'stdlib.h'),
    'strtoul': F('strtoul(const char* str, char** endptr, int base)', '把字符串按 base 进制转成 unsigned long', 'stdlib.h'),
    'strtod': F('strtod(const char* str, char** endptr)', '把字符串转成 double', 'stdlib.h'),
    'abs': F('abs(int x)', '返回 int 绝对值（long/long long 用 labs/llabs）', 'stdlib.h'),
    'labs': F('labs(long x)', '返回 long 绝对值', 'stdlib.h'),
    'llabs': F('llabs(long long x)', '返回 long long 绝对值', 'stdlib.h'),
    'rand': F('rand()', '返回伪随机整数 [0, RAND_MAX]', 'stdlib.h'),
    'srand': F('srand(unsigned int seed)', '设置随机数种子（常用 srand((unsigned)time(NULL))）', 'stdlib.h'),
    'qsort': F('qsort(void* base, size_t nmemb, size_t size, int (*compar)(const void*, const void*))', '对数组排序；compar 返回负数/0/正数决定顺序', 'stdlib.h'),
    'bsearch': F('bsearch(const void* key, const void* base, size_t nmemb, size_t size, int (*compar)(const void*, const void*))', '在有序数组中二分查找 key，返回指针或 NULL', 'stdlib.h'),
    'exit': F('exit(int status)', '结束程序并返回状态码（0 表示正常）', 'stdlib.h'),
    'abort': F('abort()', '异常终止程序', 'stdlib.h'),
    'getenv': F('getenv(const char* name)', '读取环境变量，不存在返回 NULL', 'stdlib.h'),
    'system': F('system(const char* command)', '执行系统命令', 'stdlib.h'),
    'RAND_MAX': C('rand() 能返回的最大值', 'stdlib.h'),
    # string.h
    'strlen': F('strlen(const char* s)', '返回字符串长度（不含 \\0）', 'string.h'),
    'strcpy': F('strcpy(char* dst, const char* src)', '复制 C 字符串到 dst（注意缓冲区大小）', 'string.h'),
    'strncpy': F('strncpy(char* dst, const char* src, size_t n)', '最多复制 n 个字符到 dst', 'string.h'),
    'strcat': F('strcat(char* dst, const char* src)', '把 src 拼接到 dst 末尾', 'string.h'),
    'strncat': F('strncat(char* dst, const char* src, size_t n)', '把 src 前 n 个字符拼接到 dst 末尾', 'string.h'),
    'strcmp': F('strcmp(const char* a, const char* b)', '比较两个字符串，相等返回 0', 'string.h'),
    'strncmp': F('strncmp(const char* a, const char* b, size_t n)', '比较两个字符串前 n 个字符', 'string.h'),
    'strchr': F('strchr(const char* s, int ch)', '查找字符 ch 首次出现位置，找不到返回 NULL', 'string.h'),
    'strrchr': F('strrchr(const char* s, int ch)', '查找字符 ch 最后一次出现位置', 'string.h'),
    'strstr': F('strstr(const char* haystack, const char* needle)', '查找子串 needle 首次出现位置', 'string.h'),
    'strtok': F('strtok(char* s, const char* delim)', '按分隔符切分字符串（首次传 s，之后传 NULL）', 'string.h'),
    'strspn': F('strspn(const char* s, const char* accept)', '返回 s 开头连续属于 accept 的字符数', 'string.h'),
    'strcspn': F('strcspn(const char* s, const char* reject)', '返回 s 开头连续不属于 reject 的字符数', 'string.h'),
    'strpbrk': F('strpbrk(const char* s, const char* accept)', '查找 s 中任一 accept 字符首次出现位置', 'string.h'),
    'memset': F('memset(void* ptr, int value, size_t n)', '把 ptr 开始 n 个字节设为 value（常用 0 或 -1）', 'string.h'),
    'memcpy': F('memcpy(void* dst, const void* src, size_t n)', '复制 n 字节', 'string.h'),
    'memmove': F('memmove(void* dst, const void* src, size_t n)', '复制 n 字节（源与目标可重叠）', 'string.h'),
    'memcmp': F('memcmp(const void* a, const void* b, size_t n)', '按字节比较前 n 字节', 'string.h'),
    'memchr': F('memchr(const void* s, int ch, size_t n)', '在前 n 字节中查找字符 ch', 'string.h'),
    # math.h
    'fabs': F('fabs(double x)', '返回浮点数绝对值', 'math.h'),
    'sqrt': F('sqrt(double x)', '返回平方根', 'math.h'),
    'pow': F('pow(double base, double exp)', '返回 base 的 exp 次幂', 'math.h'),
    'ceil': F('ceil(double x)', '向上取整', 'math.h'),
    'floor': F('floor(double x)', '向下取整', 'math.h'),
    'round': F('round(double x)', '四舍五入到最近整数', 'math.h'),
    'fmod': F('fmod(double x, double y)', '返回 x 除以 y 的浮点余数', 'math.h'),
    'exp': F('exp(double x)', '返回 e 的 x 次幂', 'math.h'),
    'log': F('log(double x)', '返回自然对数 ln(x)', 'math.h'),
    'log10': F('log10(double x)', '返回以 10 为底的对数', 'math.h'),
    'log2': F('log2(double x)', '返回以 2 为底的对数', 'math.h'),
    'sin': F('sin(double x)', '正弦（x 为弧度）', 'math.h'),
    'cos': F('cos(double x)', '余弦（x 为弧度）', 'math.h'),
    'tan': F('tan(double x)', '正切（x 为弧度）', 'math.h'),
    'asin': F('asin(double x)', '反正弦，返回弧度', 'math.h'),
    'acos': F('acos(double x)', '反余弦，返回弧度', 'math.h'),
    'atan': F('atan(double x)', '反正切，返回弧度', 'math.h'),
    'atan2': F('atan2(double y, double x)', '返回点 (x, y) 的极角', 'math.h'),
    'hypot': F('hypot(double x, double y)', '返回 sqrt(x*x + y*y)', 'math.h'),
    'fmin': F('fmin(double x, double y)', '返回较小者', 'math.h'),
    'fmax': F('fmax(double x, double y)', '返回较大者', 'math.h'),
    # ctype.h
    'isalpha': F('isalpha(int ch)', '判断是否为字母', 'ctype.h'),
    'isdigit': F('isdigit(int ch)', '判断是否为数字字符', 'ctype.h'),
    'isalnum': F('isalnum(int ch)', '判断是否为字母或数字', 'ctype.h'),
    'isspace': F('isspace(int ch)', '判断是否为空白字符', 'ctype.h'),
    'isupper': F('isupper(int ch)', '判断是否为大写字母', 'ctype.h'),
    'islower': F('islower(int ch)', '判断是否为小写字母', 'ctype.h'),
    'ispunct': F('ispunct(int ch)', '判断是否为标点符号', 'ctype.h'),
    'isxdigit': F('isxdigit(int ch)', '判断是否为十六进制数字', 'ctype.h'),
    'toupper': F('toupper(int ch)', '转为大写字母', 'ctype.h'),
    'tolower': F('tolower(int ch)', '转为小写字母', 'ctype.h'),
    # limits.h / float.h
    'CHAR_BIT': C('char 的位数（通常 8）', 'limits.h'),
    'CHAR_MIN': C('char 最小值', 'limits.h'),
    'CHAR_MAX': C('char 最大值', 'limits.h'),
    'INT_MAX': C('int 最大值', 'limits.h'),
    'INT_MIN': C('int 最小值', 'limits.h'),
    'UINT_MAX': C('unsigned int 最大值', 'limits.h'),
    'LONG_MAX': C('long 最大值', 'limits.h'),
    'LONG_MIN': C('long 最小值', 'limits.h'),
    'ULONG_MAX': C('unsigned long 最大值', 'limits.h'),
    'LLONG_MAX': C('long long 最大值', 'limits.h'),
    'LLONG_MIN': C('long long 最小值', 'limits.h'),
    'FLT_MAX': C('float 最大值', 'float.h'),
    'FLT_MIN': C('float 最小正数', 'float.h'),
    'FLT_EPSILON': C('float 机器精度', 'float.h'),
    'DBL_MAX': C('double 最大值', 'float.h'),
    'DBL_MIN': C('double 最小正数', 'float.h'),
    'DBL_EPSILON': C('double 机器精度', 'float.h'),
    # stdint.h / stddef.h / stdbool.h
    'size_t': T('无符号大小类型（sizeof 的结果类型）', 'stddef.h'),
    'ptrdiff_t': T('指针差值类型', 'stddef.h'),
    'NULL': C('空指针常量', 'stddef.h'),
    'offsetof': F('offsetof(type, member)', '求结构体成员偏移量（宏）', 'stddef.h'),
    'int8_t': T('8 位有符号整数', 'stdint.h'),
    'int16_t': T('16 位有符号整数', 'stdint.h'),
    'int32_t': T('32 位有符号整数', 'stdint.h'),
    'int64_t': T('64 位有符号整数', 'stdint.h'),
    'uint8_t': T('8 位无符号整数', 'stdint.h'),
    'uint16_t': T('16 位无符号整数', 'stdint.h'),
    'uint32_t': T('32 位无符号整数', 'stdint.h'),
    'uint64_t': T('64 位无符号整数', 'stdint.h'),
    'INT32_MAX': C('32 位有符号整数最大值', 'stdint.h'),
    'INT64_MAX': C('64 位有符号整数最大值', 'stdint.h'),
    'UINT32_MAX': C('32 位无符号整数最大值', 'stdint.h'),
    'UINT64_MAX': C('64 位无符号整数最大值', 'stdint.h'),
    'bool': T('布尔类型（stdbool.h）', 'stdbool.h'),
    'true': C('布尔真', 'stdbool.h'),
    'false': C('布尔假', 'stdbool.h'),
    # assert.h / time.h / signal.h
    'assert': F('assert(expression)', '断言表达式为真，失败则终止程序（宏）', 'assert.h'),
    'time': F('time(time_t* t)', '返回当前时间戳；若 t 非空也写入 *t', 'time.h'),
    'clock': F('clock()', '返回程序运行的 CPU 时钟计数', 'time.h'),
    'difftime': F('difftime(time_t t1, time_t t0)', '返回时间差（秒，double）', 'time.h'),
    'localtime': F('localtime(const time_t* timer)', '把时间戳转为本地时间 struct tm*', 'time.h'),
    'strftime': F('strftime(char* s, size_t max, const char* format, const struct tm* tm)', '按格式把时间写入字符串', 'time.h'),
    'time_t': T('时间戳类型', 'time.h'),
}

data = {
    'source': 'curated C11 stdlib completion data',
    'keywords': sorted(set(KEYWORDS)),
    'headers': sorted(set(HEADERS)),
    'globals': globals_,
}
json.dump(data, sys.stdout, ensure_ascii=False, separators=(',', ':'))
